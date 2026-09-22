import path from 'path';
import { buildPortfolioFiles, Portfolio, PortfolioLesson, portfolioStats } from '../src/utils/progress-portfolio';
const lesson: PortfolioLesson = {
  slug: 'lesson-1-basics', title: 'Linux Basics', courseSlug: 'Linux-Fundamentals', courseTitle: 'Linux Fundamentals',
  difficulty: 'Beginner', status: 'completed', prerequisites: [], completedAt: '2026-09-23T12:00:00.000Z',
  score: 100, elapsedMinutes: 40, tasks: ['Create a directory', 'Find a file'], objectives: ['Navigate Linux'],
};
const portfolio: Portfolio = { username: 'learner', updatedAt: '2026-09-23T12:00:00.000Z', appUrl: null, lessons: [lesson] };
it('builds real statistics and task-level evidence', () => {
  const files = buildPortfolioFiles(portfolio);
  expect(portfolioStats(portfolio)).toEqual({ completed: 1, total: 1, averageScore: 100, validatedTasks: 2, elapsedMinutes: 40, completedCourses: 1 });
  expect(files[0].content).toContain('▰▰▰▰▰▰▰▰▰▰ 100%');
  expect(files[0].content).toContain('<details>');
  expect(files[0].content).not.toMatch(/Updating\.\.\.|Coming Soon|localhost/);
  expect(files.find((file) => file.path.endsWith('submission.md'))!.content).toContain('- [x] Create a directory');
});
it('keeps incomplete lessons out of reports and shows prerequisite locks', () => {
  const files = buildPortfolioFiles({ ...portfolio, lessons: [lesson, { ...lesson, slug: 'permissions', title: 'Permissions', status: 'in_progress', prerequisites: [lesson.slug], score: null, tasks: [] }, { ...lesson, slug: 'users', status: 'not_started', prerequisites: ['permissions'], score: null, tasks: [] }] });
  expect(files.filter((file) => file.path.endsWith('submission.md'))).toHaveLength(1);
  expect(files[0].content).toContain('**Up next:** Permissions');
  expect(files[0].content).toContain('🔒 Prerequisites needed');
});
it('does not claim completion for an empty catalog', () => {
  const files = buildPortfolioFiles({ ...portfolio, lessons: [] });
  expect(files[0].content).not.toContain('Current curriculum complete');
  expect(files[1].content).not.toContain('NaN');
});
it('does not invent missing historical scores', () => {
  expect(portfolioStats({ ...portfolio, lessons: [{ ...lesson, score: null }] }).averageScore).toBeNull();
});
it('escapes HTML/SVG and Markdown injection', () => {
  const files = buildPortfolioFiles({ ...portfolio, username: '<script>alert(1)</script>', lessons: [{ ...lesson, title: 'Bad | <img src=x> [link](javascript:x)', tasks: ['<script>bad</script>'] }] });
  for (const file of files.filter((entry) => !entry.path.endsWith('.json'))) {
    expect(file.content).not.toContain('<script>');
    expect(file.content).not.toContain('<img src=x>');
  }
});
it('resolves every generated relative markdown link', () => {
  const files = buildPortfolioFiles(portfolio);
  const paths = new Set(files.map((file) => file.path));
  for (const file of files.filter((entry) => entry.path.endsWith('.md'))) {
    for (const match of file.content.matchAll(/\]\(([^)]+)\)/g)) {
      if (/^https?:|^#/.test(match[1])) continue;
      expect(paths.has(path.posix.normalize(path.posix.join(path.posix.dirname(file.path), decodeURIComponent(match[1]))))).toBe(true);
    }
  }
});
it('rejects colliding output paths', () => {
  expect(() => buildPortfolioFiles({ ...portfolio, lessons: [lesson, { ...lesson, courseSlug: 'Linux Fundamentals' }] })).toThrow('unique');
});
