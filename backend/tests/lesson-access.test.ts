jest.mock('../src/config/database', () => ({ query: jest.fn(), queryOne: jest.fn() }));
jest.mock('../src/config/logger', () => ({ logger: { info: jest.fn(), error: jest.fn() } }));
jest.mock('../src/services/docker.service', () => ({ dockerService: { createLabContainer: jest.fn(), destroyContainer: jest.fn() } }));
jest.mock('../src/services/validation.service', () => ({ validationService: { validate: jest.fn() } }));
jest.mock('../src/services/github.service', () => ({ githubService: { pushProgressCommit: jest.fn() } }));

import express from 'express';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { query, queryOne } from '../src/config/database';
import { checkPrerequisites } from '../src/services/lesson-access.service';
import { dockerService } from '../src/services/docker.service';
import { validationService } from '../src/services/validation.service';
import lessons from '../src/routes/lessons';
import progress from '../src/routes/progress';
import labs from '../src/routes/labs';
import { errorHandler } from '../src/middleware/errorHandler';

process.env.JWT_SECRET = 'lesson-access-test-secret';
const app = express();
app.use(express.json());
app.use('/api/lessons', lessons);
app.use('/api/progress', progress);
app.use('/api/labs', labs);
app.use(errorHandler);
const authorization = `Bearer ${jwt.sign({ userId: 'learner' }, process.env.JWT_SECRET)}`;
const prerequisite = { prerequisite_id: 'intro', prerequisite_slug: 'lesson-1-linux-basics' };

beforeEach(() => {
  jest.resetAllMocks();
  (queryOne as jest.Mock).mockResolvedValue({ id: 'locked', slug: 'locked', lesson_id: 'locked', status: 'running', container_id: 'container' });
  (query as jest.Mock).mockImplementation(async (sql: string) => sql.includes('FROM lesson_prerequisites') ? [prerequisite] : []);
});

it.each([false, true])('allows public notes with incomplete prerequisites (signed in: %s)', async (signedIn) => {
  const req = request(app).get('/api/lessons/lesson-2-files-directories-links');
  if (signedIn) req.set('Authorization', authorization);
  const res = await req;
  expect(res.status).toBe(200);
  expect(res.body.lesson.content).toContain('Inodes');
  expect(res.body.lesson.quiz).toBeUndefined();
  expect(res.body.lesson.scenarios).toBeUndefined();
  expect(res.body.lesson.labTasks).toBeUndefined();
  expect(res.body.lesson.labCredentials).toBeUndefined();
});

it.each([
  ['post', '/api/progress/locked/quiz', { answers: {} }],
  ['post', '/api/labs/start', { lessonSlug: 'locked' }],
  ['post', '/api/labs/start', { lessonSlug: 'locked', mode: 'challenge' }],
  ['post', '/api/labs/validate', { sessionId: 'existing' }],
  ['post', '/api/labs/validate', { sessionId: 'existing', mode: 'challenge' }],
  ['get', '/api/labs/active/locked', {}],
] as const)('blocks %s %s before content or side effects', async (method, url, body) => {
  const res = await request(app)[method](url).set('Authorization', authorization).send(body);
  expect(res.status).toBe(403);
  expect(res.body.code).toBe('PREREQUISITES_NOT_MET');
  expect(dockerService.createLabContainer).not.toHaveBeenCalled();
  expect(validationService.validate).not.toHaveBeenCalled();
  expect((query as jest.Mock).mock.calls.every(([sql]) => !/INSERT|UPDATE/.test(sql))).toBe(true);
});

it('allows introductory lessons for guests', async () => {
  (query as jest.Mock).mockResolvedValue([]);
  const res = await request(app).get('/api/lessons/lesson-1-linux-basics');
  expect(res.status).toBe(200);
  expect(res.body.lesson.content).toBeTruthy();
  expect(res.body.lesson.quiz).toBeUndefined();
  expect(res.body.lesson.scenarios).toBeUndefined();
});

it('allows content when all prerequisites are completed', async () => {
  (query as jest.Mock).mockImplementation(async (sql: string) => sql.includes('FROM lesson_prerequisites') ? [prerequisite] : [{ lesson_id: 'intro' }]);
  const res = await request(app).get('/api/lessons/lesson-1-linux-basics').set('Authorization', authorization);
  expect(res.status).toBe(200);
  expect(res.body.lesson.content).toBeTruthy();
});

it('requires every prerequisite, not just one', async () => {
  (query as jest.Mock).mockResolvedValueOnce([prerequisite, { prerequisite_id: 'second', prerequisite_slug: 'second' }]).mockResolvedValueOnce([{ lesson_id: 'intro' }]);
  await expect(checkPrerequisites('learner', 'locked')).resolves.toEqual({ canAccess: false, missingPrerequisites: ['second'] });
});

it('returns the configured lab credentials beside the lesson task data', async () => {
  (query as jest.Mock).mockResolvedValue([]);
  const res = await request(app).get('/api/lessons/lesson-6-users-groups').set('Authorization', authorization);
  expect(res.status).toBe(200);
  expect(res.body.lesson.labCredentials).toEqual({ username: 'learner', password: 'user123' });
  expect(res.body.lesson.labTasks).toHaveLength(8);
  expect(res.body.lesson.quiz.questions).toHaveLength(10);
  expect(res.body.lesson.scenarios.challengeLab.tasks).toHaveLength(4);
});

it('requires a recorded quiz pass as well as completed lab progress', async () => {
  await checkPrerequisites('learner', 'locked');
  expect((query as jest.Mock).mock.calls[1][0]).toContain("status = 'completed' AND quiz_passed = TRUE");
});

it('returns the complete package-management curriculum to an eligible learner', async () => {
  (query as jest.Mock).mockResolvedValue([]);
  const res = await request(app).get('/api/lessons/lesson-7-package-management').set('Authorization', authorization);
  expect(res.status).toBe(200);
  expect(res.body.lesson.content).toContain('Repositories and Signing Keys');
  expect(res.body.lesson.labTasks).toHaveLength(6);
  expect(res.body.lesson.quiz.questions).toHaveLength(10);
  expect(res.body.lesson.scenarios.challengeLab.tasks).toHaveLength(3);
  expect(res.body.lesson.labCredentials).toEqual({ username: 'learner', password: 'user123' });
});

it('returns the process curriculum and unprivileged lab tasks to an eligible learner', async () => {
  (query as jest.Mock).mockResolvedValue([]);
  const res = await request(app).get('/api/lessons/lesson-8-processes-terminal-sessions').set('Authorization', authorization);
  expect(res.status).toBe(200);
  expect(res.body.lesson.content).toContain('Foreground, Background, and Stopped Jobs');
  expect(res.body.lesson.labTasks).toHaveLength(7);
  expect(res.body.lesson.quiz.questions).toHaveLength(10);
  expect(res.body.lesson.scenarios.challengeLab.tasks).toHaveLength(4);
  expect(res.body.lesson.labCredentials).toBeUndefined();
});

it('returns offline systemd exercises without requiring elevated lab privileges', async () => {
  (query as jest.Mock).mockResolvedValue([]);
  const res = await request(app).get('/api/lessons/lesson-9-boot-process-systemd').set('Authorization', authorization);
  expect(res.status).toBe(200);
  expect(res.body.lesson.content).toContain('Guided Practice — Prepare the Offline Root');
  expect(res.body.lesson.labTasks).toHaveLength(6);
  expect(res.body.lesson.quiz.questions).toHaveLength(10);
  expect(res.body.lesson.scenarios.challengeLab.tasks).toHaveLength(4);
  expect(res.body.lesson.labCredentials).toBeUndefined();
});

it('returns complete log-analysis and rotation exercises to an eligible learner', async () => {
  (query as jest.Mock).mockResolvedValue([]);
  const res = await request(app).get('/api/lessons/lesson-10-logs-log-rotation').set('Authorization', authorization);
  expect(res.status).toBe(200);
  expect(res.body.lesson.content).toContain('Guided Practice — Investigate and Rotate');
  expect(res.body.lesson.labTasks).toHaveLength(6);
  expect(res.body.lesson.quiz.questions).toHaveLength(10);
  expect(res.body.lesson.scenarios.challengeLab.tasks).toHaveLength(4);
  expect(res.body.lesson.labCredentials).toBeUndefined();
});

it('places the first two-digit lesson after lesson 9 in course navigation', async () => {
  const slugs = ['lesson-10-logs-log-rotation', 'lesson-9-boot-process-systemd', 'lesson-1-linux-basics'];
  const records = slugs.map((slug) => ({ id: slug, slug, title: slug, topic: 'Linux Fundamentals', difficulty: 'Beginner', estimated_time_minutes: 85, created_at: '2026-01-01' }));
  (query as jest.Mock).mockImplementation(async (sql: string) => sql.includes('FROM lessons') ? records : []);
  const res = await request(app).get('/api/lessons/courses');
  expect(res.status).toBe(200);
  expect(res.body.courses[0].lessons.map((lesson: { slug: string }) => lesson.slug)).toEqual([
    'lesson-1-linux-basics', 'lesson-9-boot-process-systemd', 'lesson-10-logs-log-rotation',
  ]);
});


it('serves Shell lesson 2 independent practice to eligible learners', async () => {
  (query as jest.Mock).mockResolvedValue([]);
  const res = await request(app).get('/api/lessons/lesson-2-variables-quoting-expansion').set('Authorization', authorization);
  expect(res.status).toBe(200);
  expect(res.body.lesson.content).toContain('## Independent Practice');
  expect(res.body.lesson.content).not.toContain('## Guided Lab');
  expect(res.body.lesson.labTasks).toHaveLength(5);
  expect(res.body.lesson.quiz.questions).toHaveLength(10);
  expect(res.body.lesson.scenarios.challengeLab.tasks).toHaveLength(3);
  expect(res.body.lesson.scenarios.challengeLab.noHints).toBe(true);
});

it('keeps Shell lesson 2 notes public while its prerequisite is incomplete', async () => {
  const res = await request(app).get('/api/lessons/lesson-2-variables-quoting-expansion');
  expect(res.status).toBe(200);
  expect(res.body.lesson.content).toContain('## Assignment and Names');
  expect(res.body.lesson.quiz).toBeUndefined();
  expect(res.body.lesson.labTasks).toBeUndefined();
});


it('serves Shell lesson 3 with independent exercises and challenge', async () => {
  (query as jest.Mock).mockResolvedValue([]);
  const res = await request(app).get('/api/lessons/lesson-3-input-output-arguments').set('Authorization', authorization);
  expect(res.status).toBe(200);
  expect(res.body.lesson.content).toContain('## Independent Practice');
  expect(res.body.lesson.labTasks).toHaveLength(5);
  expect(res.body.lesson.quiz.questions).toHaveLength(10);
  expect(res.body.lesson.scenarios.challengeLab.tasks).toHaveLength(3);
  expect(res.body.lesson.scenarios.challengeLab.noHints).toBe(true);
});

it('keeps Shell lesson 3 notes public before its prerequisite is completed', async () => {
  const res = await request(app).get('/api/lessons/lesson-3-input-output-arguments');
  expect(res.status).toBe(200);
  expect(res.body.lesson.content).toContain('## Positional Arguments');
  expect(res.body.lesson.quiz).toBeUndefined();
  expect(res.body.lesson.labTasks).toBeUndefined();
});


it('serves Shell lesson 4 independent decision exercises', async () => {
  (query as jest.Mock).mockResolvedValue([]);
  const res = await request(app).get('/api/lessons/lesson-4-conditions-decisions').set('Authorization', authorization);
  expect(res.status).toBe(200);
  expect(res.body.lesson.content).toContain('## Independent Practice');
  expect(res.body.lesson.labTasks).toHaveLength(5);
  expect(res.body.lesson.quiz.questions).toHaveLength(10);
  expect(res.body.lesson.scenarios.challengeLab.tasks).toHaveLength(3);
  expect(res.body.lesson.scenarios.challengeLab.noHints).toBe(true);
});

it('keeps Shell lesson 4 notes public before its prerequisite is completed', async () => {
  const res = await request(app).get('/api/lessons/lesson-4-conditions-decisions');
  expect(res.status).toBe(200);
  expect(res.body.lesson.content).toContain('## Decisions Begin with Exit Status');
  expect(res.body.lesson.quiz).toBeUndefined();
  expect(res.body.lesson.labTasks).toBeUndefined();
});


it('serves Shell lesson 5 independent arithmetic and loop exercises', async () => {
  (query as jest.Mock).mockResolvedValue([]);
  const res = await request(app).get('/api/lessons/lesson-5-arithmetic-loops').set('Authorization', authorization);
  expect(res.status).toBe(200);
  expect(res.body.lesson.content).toContain('## Independent Practice');
  expect(res.body.lesson.labTasks).toHaveLength(6);
  expect(res.body.lesson.quiz.questions).toHaveLength(10);
  expect(res.body.lesson.scenarios.challengeLab.tasks).toHaveLength(3);
  expect(res.body.lesson.scenarios.challengeLab.noHints).toBe(true);
});

it('keeps Shell lesson 5 notes public before its prerequisite is completed', async () => {
  const res = await request(app).get('/api/lessons/lesson-5-arithmetic-loops');
  expect(res.status).toBe(200);
  expect(res.body.lesson.content).toContain('## Integer Arithmetic');
  expect(res.body.lesson.quiz).toBeUndefined();
  expect(res.body.lesson.labTasks).toBeUndefined();
});


it('serves Shell lesson 6 independent function-library exercises', async () => {
  (query as jest.Mock).mockResolvedValue([]);
  const res = await request(app).get('/api/lessons/lesson-6-functions-organization').set('Authorization', authorization);
  expect(res.status).toBe(200);
  expect(res.body.lesson.content).toContain('## Independent Practice');
  expect(res.body.lesson.labTasks).toHaveLength(5);
  expect(res.body.lesson.quiz.questions).toHaveLength(10);
  expect(res.body.lesson.scenarios.challengeLab.tasks).toHaveLength(3);
  expect(res.body.lesson.scenarios.challengeLab.noHints).toBe(true);
});

it('keeps Shell lesson 6 notes public before its prerequisite is completed', async () => {
  const res = await request(app).get('/api/lessons/lesson-6-functions-organization');
  expect(res.status).toBe(200);
  expect(res.body.lesson.content).toContain('## Function Arguments');
  expect(res.body.lesson.quiz).toBeUndefined();
  expect(res.body.lesson.labTasks).toBeUndefined();
});


it('serves Shell lesson 7 independent string and array exercises', async () => {
  (query as jest.Mock).mockResolvedValue([]);
  const res = await request(app).get('/api/lessons/lesson-7-strings-arrays-patterns').set('Authorization', authorization);
  expect(res.status).toBe(200);
  expect(res.body.lesson.content).toContain('## Independent Practice');
  expect(res.body.lesson.labTasks).toHaveLength(6);
  expect(res.body.lesson.quiz.questions).toHaveLength(10);
  expect(res.body.lesson.scenarios.challengeLab.tasks).toHaveLength(3);
  expect(res.body.lesson.scenarios.challengeLab.noHints).toBe(true);
});

it('keeps Shell lesson 7 notes public before its prerequisite is completed', async () => {
  const res = await request(app).get('/api/lessons/lesson-7-strings-arrays-patterns');
  expect(res.status).toBe(200);
  expect(res.body.lesson.content).toContain('## Indexed Arrays Preserve Separate Values');
  expect(res.body.lesson.quiz).toBeUndefined();
  expect(res.body.lesson.labTasks).toBeUndefined();
});

it('serves Shell lesson 8 independent stream and pipeline exercises', async () => {
  (query as jest.Mock).mockResolvedValue([]);
  const res = await request(app).get('/api/lessons/lesson-8-pipes-redirection-data-flow').set('Authorization', authorization);
  expect(res.status).toBe(200);
  expect(res.body.lesson.content).toContain('## Independent Practice');
  expect(res.body.lesson.labTasks).toHaveLength(6);
  expect(res.body.lesson.quiz.questions).toHaveLength(10);
  expect(res.body.lesson.scenarios.challengeLab.tasks).toHaveLength(3);
  expect(res.body.lesson.scenarios.challengeLab.noHints).toBe(true);
});

it('keeps Shell lesson 8 notes public before its prerequisite is completed', async () => {
  const res = await request(app).get('/api/lessons/lesson-8-pipes-redirection-data-flow');
  expect(res.status).toBe(200);
  expect(res.body.lesson.content).toContain('## Standard Streams and File Descriptors');
  expect(res.body.lesson.quiz).toBeUndefined();
  expect(res.body.lesson.labTasks).toBeUndefined();
});

it('serves Shell lesson 9 independent file and text exercises', async () => {
  (query as jest.Mock).mockResolvedValue([]);
  const res = await request(app).get('/api/lessons/lesson-9-finding-files-processing-text').set('Authorization', authorization);
  expect(res.status).toBe(200);
  expect(res.body.lesson.content).toContain('## Independent Practice');
  expect(res.body.lesson.labTasks).toHaveLength(6);
  expect(res.body.lesson.quiz.questions).toHaveLength(10);
  expect(res.body.lesson.scenarios.challengeLab.tasks).toHaveLength(3);
  expect(res.body.lesson.scenarios.challengeLab.noHints).toBe(true);
});

it('keeps Shell lesson 9 notes public before its prerequisite is completed', async () => {
  const res = await request(app).get('/api/lessons/lesson-9-finding-files-processing-text');
  expect(res.status).toBe(200);
  expect(res.body.lesson.content).toContain('## Finding Files with Explicit Rules');
  expect(res.body.lesson.quiz).toBeUndefined();
  expect(res.body.lesson.labTasks).toBeUndefined();
});

it('serves Shell lesson 10 independent sed exercises', async () => {
  (query as jest.Mock).mockResolvedValue([]);
  const res = await request(app).get('/api/lessons/lesson-10-sed-stream-editing').set('Authorization', authorization);
  expect(res.status).toBe(200);
  expect(res.body.lesson.content).toContain('## Independent Practice');
  expect(res.body.lesson.labTasks).toHaveLength(6);
  expect(res.body.lesson.quiz.questions).toHaveLength(10);
  expect(res.body.lesson.scenarios.challengeLab.tasks).toHaveLength(3);
  expect(res.body.lesson.scenarios.challengeLab.noHints).toBe(true);
});

it('keeps Shell lesson 10 notes public before its prerequisite is completed', async () => {
  const res = await request(app).get('/api/lessons/lesson-10-sed-stream-editing');
  expect(res.status).toBe(200);
  expect(res.body.lesson.content).toContain('## The sed Processing Cycle');
  expect(res.body.lesson.quiz).toBeUndefined();
  expect(res.body.lesson.labTasks).toBeUndefined();
});

it('serves Shell lesson 11 independent awk exercises', async () => {
  (query as jest.Mock).mockResolvedValue([]);
  const res = await request(app).get('/api/lessons/lesson-11-awk-text-reports').set('Authorization', authorization);
  expect(res.status).toBe(200);
  expect(res.body.lesson.content).toContain('## Independent Practice');
  expect(res.body.lesson.labTasks).toHaveLength(6);
  expect(res.body.lesson.quiz.questions).toHaveLength(10);
  expect(res.body.lesson.scenarios.challengeLab.tasks).toHaveLength(3);
  expect(res.body.lesson.scenarios.challengeLab.noHints).toBe(true);
});

it('keeps Shell lesson 11 notes public before its prerequisite is completed', async () => {
  const res = await request(app).get('/api/lessons/lesson-11-awk-text-reports');
  expect(res.status).toBe(200);
  expect(res.body.lesson.content).toContain('## Patterns and Actions');
  expect(res.body.lesson.quiz).toBeUndefined();
  expect(res.body.lesson.labTasks).toBeUndefined();
});

it('serves Shell lesson 12 independent CLI exercises', async () => {
  (query as jest.Mock).mockResolvedValue([]);
  const res = await request(app).get('/api/lessons/lesson-12-command-line-tools').set('Authorization', authorization);
  expect(res.status).toBe(200);
  expect(res.body.lesson.content).toContain('## Independent Practice');
  expect(res.body.lesson.labTasks).toHaveLength(6);
  expect(res.body.lesson.quiz.questions).toHaveLength(10);
  expect(res.body.lesson.scenarios.challengeLab.tasks).toHaveLength(3);
  expect(res.body.lesson.scenarios.challengeLab.noHints).toBe(true);
});

it('keeps Shell lesson 12 notes public before its prerequisite is completed', async () => {
  const res = await request(app).get('/api/lessons/lesson-12-command-line-tools');
  expect(res.status).toBe(200);
  expect(res.body.lesson.content).toContain('## Options and Operands');
  expect(res.body.lesson.quiz).toBeUndefined();
  expect(res.body.lesson.labTasks).toBeUndefined();
});
