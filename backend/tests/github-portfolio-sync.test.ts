jest.mock('octokit', () => ({ Octokit: jest.fn() }));
jest.mock('../src/config/redis', () => ({ redisGet: jest.fn() }));
jest.mock('../src/config/database', () => ({ query: jest.fn(), queryOne: jest.fn() }));
jest.mock('../src/config/logger', () => ({ logger: { info: jest.fn(), error: jest.fn() } }));
import { Octokit } from 'octokit';
import { redisGet } from '../src/config/redis';
import { query, queryOne } from '../src/config/database';
import { githubService } from '../src/services/github.service';
const completion = { userId: 'private-user-id', lessonSlug: 'lesson-1-linux-basics', lessonTitle: 'Linux Basics', score: 100, timeSpentMinutes: 20, tasksCompleted: ['Create files'] };
const row = { slug: completion.lessonSlug, title: completion.lessonTitle, topic: 'Linux Fundamentals', difficulty: 'Beginner', status: 'completed', completed_at: '2026-09-23T12:00:00Z', lab_score: 100, elapsed_minutes: '20', validation_output: 'TASK:T1:Create files:PASS:Correct\nLAB_STATUS:COMPLETE', prerequisites: [] };
let rest: any;
beforeEach(() => {
  jest.clearAllMocks();
  delete process.env.PUBLIC_APP_URL;
  process.env.FRONTEND_URL = 'http://localhost:3001';
  (redisGet as jest.Mock).mockResolvedValue('private-token');
  (queryOne as jest.Mock).mockResolvedValue({ github_username: 'learner' });
  (query as jest.Mock).mockResolvedValue([row]);
  rest = {
    repos: { get: jest.fn().mockResolvedValue({ data: { default_branch: 'learning' } }), createForAuthenticatedUser: jest.fn().mockResolvedValue({ data: { default_branch: 'learning' } }) },
    git: {
      getRef: jest.fn().mockResolvedValue({ data: { object: { sha: 'parent' } } }),
      getCommit: jest.fn().mockResolvedValue({ data: { tree: { sha: 'base-tree-with-notes' } } }),
      createTree: jest.fn().mockResolvedValue({ data: { sha: 'new-tree' } }),
      createCommit: jest.fn().mockResolvedValue({ data: { sha: 'new-commit', html_url: 'https://github.com/learner/learnops-progress/commit/new-commit' } }),
      updateRef: jest.fn().mockResolvedValue({ data: {} }),
    },
  };
  (Octokit as unknown as jest.Mock).mockImplementation(() => ({ rest }));
});
it('upgrades existing repositories in one commit on the actual default branch', async () => {
  expect((await githubService.pushProgressCommit(completion)).commitUrl).toContain('new-commit');
  expect(rest.repos.createForAuthenticatedUser).not.toHaveBeenCalled();
  expect(rest.git.createCommit).toHaveBeenCalledTimes(1);
  expect(rest.git.createTree.mock.calls[0][0].base_tree).toBe('base-tree-with-notes');
  expect(rest.git.updateRef).toHaveBeenCalledWith(expect.objectContaining({ ref: 'heads/learning', force: false }));
  const content = JSON.stringify(rest.git.createTree.mock.calls[0][0].tree);
  expect(content).toContain('assets/learning-dashboard.svg');
  expect(content).toContain('Linux-Fundamentals/lesson-1-linux-basics/submission.md');
  expect(content).not.toMatch(/private-token|private-user-id|user123|localhost/);
});
it('creates a repository only on 404', async () => {
  rest.repos.get.mockRejectedValueOnce({ status: 404 });
  expect((await githubService.pushProgressCommit(completion)).repositoryCreated).toBe(true);
  expect(rest.repos.createForAuthenticatedUser).toHaveBeenCalledTimes(1);
});
it.each([401, 403, 500])('does not create a repository on GitHub error %i', async (status) => {
  rest.repos.get.mockRejectedValue({ status });
  expect((await githubService.pushProgressCommit(completion)).commitUrl).toBeNull();
  expect(rest.repos.createForAuthenticatedUser).not.toHaveBeenCalled();
});
it('refreshes the database and branch after a concurrent push', async () => {
  rest.git.updateRef.mockRejectedValueOnce({ status: 422 });
  (query as jest.Mock).mockResolvedValueOnce([row]).mockResolvedValueOnce([row, { ...row, slug: 'lesson-2-linux-permissions', title: 'Permissions' }]);
  expect((await githubService.pushProgressCommit(completion)).commitUrl).not.toBeNull();
  expect(rest.git.getRef).toHaveBeenCalledTimes(2);
  expect(query).toHaveBeenCalledTimes(2);
  expect(JSON.stringify(rest.git.createTree.mock.calls[1][0].tree)).toContain('lesson-2-linux-permissions/submission.md');
});
it('skips disconnected accounts', async () => {
  (redisGet as jest.Mock).mockResolvedValue(null);
  expect((await githubService.pushProgressCommit(completion)).commitUrl).toBeNull();
  expect(rest.git.createTree).not.toHaveBeenCalled();
});
it('does not export lab credentials from metadata', async () => {
  (query as jest.Mock).mockResolvedValue([{ ...row, slug: 'lesson-3-users-groups' }]);
  await githubService.pushProgressCommit(completion);
  expect(JSON.stringify(rest.git.createTree.mock.calls[0][0].tree)).not.toMatch(/user123|labCredentials/);
});
it('includes working public lesson URLs when configured', async () => {
  process.env.PUBLIC_APP_URL = 'https://learnops.example.com/';
  await githubService.pushProgressCommit(completion);
  expect(JSON.stringify(rest.git.createTree.mock.calls[0][0].tree)).toContain('https://learnops.example.com/lessons/lesson-1-linux-basics');
});
