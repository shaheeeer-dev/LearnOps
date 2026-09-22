import { Octokit } from 'octokit';
import fs from 'fs/promises';
import path from 'path';
import { redisGet } from '../config/redis';
import { query, queryOne } from '../config/database';
import { logger } from '../config/logger';
import { resolveLessonLocation } from '../utils/lessons';
import { buildPortfolioFiles, pathSegment, Portfolio, PortfolioLesson } from '../utils/progress-portfolio';

interface LessonCompletion {
  userId: string;
  lessonSlug: string;
  lessonTitle: string;
  score: number;
  timeSpentMinutes: number;
  tasksCompleted: string[];
}
interface RepositoryResult { commitUrl: string | null; repositoryCreated: boolean }
interface ProgressRow {
  slug: string;
  title: string;
  topic: string;
  difficulty: string;
  status: PortfolioLesson['status'];
  completed_at: Date | string | null;
  lab_score: number | null;
  elapsed_minutes: string | number | null;
  validation_output: string | null;
  prerequisites: string[];
}
function statusCode(error: unknown): number | undefined {
  return error && typeof error === 'object' && 'status' in error ? Number(error.status) : undefined;
}
function publicAppUrl(): string | null {
  const configured = process.env.PUBLIC_APP_URL || process.env.FRONTEND_URL;
  if (!configured) return null;
  try {
    const url = new URL(configured);
    if (url.protocol !== 'https:' || url.username || url.password ||
      /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[)/.test(url.hostname) ||
      !url.hostname.includes('.') || /\.(local|test|internal)$/.test(url.hostname)) return null;
    return `${url.origin}${url.pathname}`.replace(/\/$/, '');
  } catch { return null; }
}

export const githubService = {
  async pushProgressCommit(completion: LessonCompletion): Promise<RepositoryResult> {
    const { userId, lessonSlug, lessonTitle } = completion;
    let repositoryCreated = false;
    try {
      const accessToken = await redisGet(`gh_token:${userId}`);
      if (!accessToken) return { commitUrl: null, repositoryCreated };
      const user = await queryOne<{ github_username: string | null }>(
        'SELECT github_username FROM users WHERE id = $1', [userId]
      );
      if (!user?.github_username) return { commitUrl: null, repositoryCreated };
      const owner = user.github_username;
      const repo = 'learnops-progress';
      const octokit = new Octokit({ auth: accessToken });
      const repository = await this._ensureRepo(octokit, owner, repo);
      repositoryCreated = repository.created;
      const branch = repository.defaultBranch;

      // A single fast-forward commit updates all generated files. If another sync
      // wins the race, reload BOTH the branch and database snapshot before retrying.
      for (let attempt = 0; attempt < 3; attempt++) {
        const { data: ref } = await this._readHead(octokit, owner, repo, branch);
        const { data: head } = await octokit.rest.git.getCommit({ owner, repo, commit_sha: ref.object.sha });
        const portfolio = await this._loadPortfolio(userId, owner);
        const files = buildPortfolioFiles(portfolio);
        const { data: tree } = await octokit.rest.git.createTree({
          owner, repo, base_tree: head.tree.sha,
          tree: files.map((file) => ({ path: file.path, mode: '100644' as const, type: 'blob' as const, content: file.content })),
        });
        const { data: commit } = await octokit.rest.git.createCommit({
          owner, repo, tree: tree.sha, parents: [ref.object.sha],
          message: `learn: complete ${lessonTitle.replace(/[\r\n]+/g, ' ')}\n\nRefresh learning dashboard, course progress and validated lesson reports.`,
        });
        try {
          await octokit.rest.git.updateRef({ owner, repo, ref: `heads/${branch}`, sha: commit.sha, force: false });
          logger.info({ owner, repo, lessonSlug, commit: commit.sha }, 'Learning portfolio synced');
          return { commitUrl: commit.html_url, repositoryCreated };
        } catch (error) {
          if (attempt === 2 || ![409, 422].includes(statusCode(error) ?? 0)) throw error;
        }
      }
    } catch (error) {
      // Never log Octokit's request object: it can include authorization headers.
      logger.error({ userId, lessonSlug, status: statusCode(error) }, 'GitHub portfolio sync failed');
    }
    return { commitUrl: null, repositoryCreated };
  },

  async _ensureRepo(octokit: Octokit, owner: string, repo: string) {
    try {
      const { data } = await octokit.rest.repos.get({ owner, repo });
      return { created: false, defaultBranch: data.default_branch };
    } catch (error) {
      if (statusCode(error) !== 404) throw error;
      try {
        const { data } = await octokit.rest.repos.createForAuthenticatedUser({
          name: repo,
          description: 'My hands-on DevOps learning portfolio — validated labs, course progress and milestones, powered by LearnOps.',
          private: false, auto_init: true,
        });
        return { created: true, defaultBranch: data.default_branch };
      } catch (createError) {
        // Two first completions can attempt repository creation concurrently.
        if (statusCode(createError) !== 422) throw createError;
        const { data } = await octokit.rest.repos.get({ owner, repo });
        return { created: false, defaultBranch: data.default_branch };
      }
    }
  },

  async _readHead(octokit: Octokit, owner: string, repo: string, branch: string) {
    for (let attempt = 0; ; attempt++) {
      try {
        return await octokit.rest.git.getRef({ owner, repo, ref: `heads/${branch}` });
      } catch (error) {
        if (attempt === 2 || ![404, 409].includes(statusCode(error) ?? 0)) throw error;
        await new Promise((resolve) => setTimeout(resolve, 250 * (attempt + 1)));
      }
    }
  },

  async _loadPortfolio(userId: string, username: string): Promise<Portfolio> {
    const rows = await query<ProgressRow>(
      `SELECT l.slug, l.title, l.topic, l.difficulty,
         COALESCE(p.status, 'not_started') AS status,
         p.completed_at, s.score AS lab_score, s.validation_output,
         CASE WHEN p.completed_at IS NOT NULL AND p.started_at IS NOT NULL
           THEN GREATEST(0, EXTRACT(EPOCH FROM (p.completed_at - p.started_at)) / 60)
           ELSE NULL END AS elapsed_minutes,
         ARRAY(SELECT prerequisite.slug FROM lesson_prerequisites lp
           JOIN lessons prerequisite ON prerequisite.id = lp.prerequisite_lesson_id
           WHERE lp.lesson_id = l.id ORDER BY prerequisite.slug) AS prerequisites
       FROM lessons l
       LEFT JOIN lesson_progress p ON p.lesson_id = l.id AND p.user_id = $1
       LEFT JOIN LATERAL (
         SELECT score, validation_output FROM lab_submissions
         WHERE lesson_id = l.id AND user_id = $1 AND status = 'passed' AND mode = 'standard'
         ORDER BY submitted_at DESC, id DESC LIMIT 1
       ) s ON true
       ORDER BY l.created_at, l.slug`, [userId]
    );
    const lessons = await Promise.all(rows.map(async (row): Promise<PortfolioLesson> => {
      const location = await resolveLessonLocation(row.slug);
      let objectives: string[] = [];
      if (location) {
        try {
          const metadata = JSON.parse(await fs.readFile(path.join(location.lessonDir, 'metadata.json'), 'utf8'));
          if (Array.isArray(metadata.learningObjectives)) {
            objectives = metadata.learningObjectives.filter((value: unknown): value is string => typeof value === 'string');
          }
        } catch { /* Historical reports remain usable when a lesson has been removed. */ }
      }
      const tasks = row.status === 'completed'
        ? (row.validation_output ?? '').split(/\r?\n/).flatMap((line) => {
          const match = /^TASK:T[1-9]\d*:(.+?):PASS:/.exec(line);
          return match ? [match[1]] : [];
        }) : [];
      return {
        slug: pathSegment(row.slug), title: row.title,
        courseSlug: pathSegment(location?.courseSlug ?? row.topic ?? 'General'),
        courseTitle: location?.courseTitle ?? row.topic ?? 'General',
        difficulty: row.difficulty,
        status: row.status, prerequisites: row.prerequisites,
        completedAt: row.completed_at ? new Date(row.completed_at).toISOString() : null,
        score: row.status === 'completed' && row.lab_score !== null ? Number(row.lab_score) : null,
        elapsedMinutes: row.elapsed_minutes === null ? null : Math.max(0, Math.round(Number(row.elapsed_minutes))),
        tasks, objectives,
      };
    }));
    return { username, updatedAt: new Date().toISOString(), appUrl: publicAppUrl(), lessons };
  },
};
