import { Octokit } from 'octokit';
import { redisGet } from '../config/redis';
import { queryOne } from '../config/database';
import { logger } from '../config/logger';

interface LessonCompletion {
  userId: string;
  lessonSlug: string;
  lessonTitle: string;
  score: number;
  timeSpentMinutes: number;
  tasksCompleted: string[];
}

interface LessonInfo {
  courseSlug: string;
  courseTitle: string;
  difficulty: string;
}

interface RepositoryResult {
  commitUrl: string | null;
  repositoryCreated: boolean;
}

export const githubService = {
  async pushProgressCommit(
    completion: LessonCompletion
  ): Promise<RepositoryResult> {
    const {
      userId,
      lessonSlug,
      lessonTitle,
      score,
      timeSpentMinutes,
      tasksCompleted,
    } = completion;

    try {
      // -----------------------------------------------------------------------
      // GitHub authentication
      // -----------------------------------------------------------------------

      const accessToken = await redisGet(`gh_token:${userId}`);

      if (!accessToken) {
        logger.info(
          { userId },
          'No GitHub token — skipping progress sync'
        );

        return {
          commitUrl: null,
          repositoryCreated: false,
        };
      }

      const user = await queryOne<{
        github_username: string | null;
      }>(
        `
        SELECT github_username
        FROM users
        WHERE id = $1
        `,
        [userId]
      );

      if (!user?.github_username) {
        logger.info(
          { userId },
          'No GitHub username — skipping progress sync'
        );

        return {
          commitUrl: null,
          repositoryCreated: false,
        };
      }

      const lesson = await queryOne<LessonInfo>(
        `
        SELECT
          COALESCE(topic, 'General') as "courseTitle",
          COALESCE(REPLACE(topic, ' ', '-'), 'General') as "courseSlug",
          COALESCE(difficulty, 'Beginner') as difficulty
        FROM lessons
        WHERE slug = $1
        `,
        [lessonSlug]
      );

      if (!lesson) {
        logger.warn(
          { lessonSlug },
          'Lesson metadata not found'
        );

        return {
          commitUrl: null,
          repositoryCreated: false,
        };
      }

      const owner = user.github_username;
      const repoName = 'learnops-progress';

      const octokit = new Octokit({
        auth: accessToken,
      });

      // -----------------------------------------------------------------------
      // Ensure repository exists
      // -----------------------------------------------------------------------

      const repositoryCreated = await this._ensureRepo(
        octokit,
        owner,
        repoName
      );

      // -----------------------------------------------------------------------
      // Build submission markdown
      // -----------------------------------------------------------------------

      const completedAt = new Date()
        .toISOString()
        .split('T')[0];

      const submissionMarkdown =
        this._buildSubmissionMarkdown({
          lessonTitle,
          completedAt,
          difficulty: lesson.difficulty,
          timeSpentMinutes,
          score,
          tasksCompleted,
        });

      // -----------------------------------------------------------------------
      // Better repository structure
      // learnops-progress/
      // └── Shell-Scripting/
      //     └── lesson-1-bash-basics/
      //         └── submission.md
      // -----------------------------------------------------------------------

      const submissionPath =
        `${lesson.courseSlug}/${lessonSlug}/submission.md`;

      const commitUrl = await this._pushFile(
        octokit,
        owner,
        repoName,
        submissionPath,
        submissionMarkdown,
        `feat(${lesson.courseSlug.toLowerCase()}): complete ${lessonTitle}`
      );

      // -----------------------------------------------------------------------
      // README
      // (will become dynamic later)
      // -----------------------------------------------------------------------

      const readme = this._buildRepositoryReadme({
        username: owner,
      });

      await this._pushFile(
        octokit,
        owner,
        repoName,
        'README.md',
        readme,
        'docs: update learning progress'
      );

      logger.info(
        {
          owner,
          repoName,
          lessonSlug,
          commitUrl,
        },
        'Progress synced to GitHub'
      );

      return {
        commitUrl,
        repositoryCreated,
      };
    } catch (err) {
      logger.error(
        {
          err,
          userId,
          lessonSlug,
        },
        'GitHub sync failed'
      );

      return {
        commitUrl: null,
        repositoryCreated: false,
      };
    }
  },

  async _ensureRepo(
    octokit: Octokit,
    owner: string,
    repoName: string
  ): Promise<boolean> {
    try {
      await octokit.rest.repos.get({
        owner,
        repo: repoName,
      });

      return false;
    } catch {
      await octokit.rest.repos.createForAuthenticatedUser({
        name: repoName,
        description:
          '🚀 My DevOps learning journey powered by LearnOps',
        private: false,
        auto_init: true,
      });

      // Wait 2 seconds for GitHub to finish initializing the repository & default branch
      await new Promise((resolve) => setTimeout(resolve, 2000));

      return true;
    }
  },
  async _pushFile(
    octokit: Octokit,
    owner: string,
    repo: string,
    path: string,
    content: string,
    commitMessage: string
  ): Promise<string> {
    const encoded = Buffer.from(content).toString('base64');

    let sha: string | undefined;

    try {
      const { data } = await octokit.rest.repos.getContent({
        owner,
        repo,
        path,
      });

      if ('sha' in data) {
        sha = data.sha;
      }
    } catch {
      // File does not exist yet.
    }

    const { data } =
      await octokit.rest.repos.createOrUpdateFileContents({
        owner,
        repo,
        path,
        message: commitMessage,
        content: encoded,
        ...(sha ? { sha } : {}),
      });

    return data.commit.html_url ?? '';
  },

  _buildRepositoryReadme(opts: {
    username: string;
  }): string {
    const { username } = opts;

    return `# 🚀 ${username}'s LearnOps Journey

<p align="center">
  <img src="https://skillicons.dev/icons?i=linux,bash,docker,git,github,nginx,jenkins,kubernetes" />
</p>

---

## 📚 Course Progress

| Course | Progress |
|---------|----------|
| 🐧 Linux Fundamentals | Coming Soon |
| 💻 Shell Scripting | Coming Soon |
| 🐳 Docker | Coming Soon |
| 🌐 Nginx | Coming Soon |
| ☸️ Kubernetes | Coming Soon |

---

## ✅ Recently Completed

Progress will automatically appear here as you complete lessons.

---

## 📊 Learning Statistics

- 🎓 Lessons Completed: Updating...
- ⭐ Average Score: Updating...
- ⏱ Total Study Time: Updating...
- 🔥 Learning Streak: Updating...

---

## 🏆 Achievements

Complete lessons to unlock achievements.

---

> This repository is automatically maintained by **LearnOps**.

Every completed lesson adds a new report documenting your DevOps learning journey.

Happy Learning! 🚀
`;
  },

  _buildSubmissionMarkdown(opts: {
    lessonTitle: string;
    completedAt: string;
    difficulty: string;
    timeSpentMinutes: number;
    score: number;
    tasksCompleted: string[];
  }): string {
    const {
      lessonTitle,
      completedAt,
      difficulty,
      timeSpentMinutes,
      score,
      tasksCompleted,
    } = opts;

    const taskList =
      tasksCompleted.length > 0
        ? tasksCompleted.map(task => `- ✅ ${task}`).join('\n')
        : '- ✅ All lab tasks completed';

    return `# 🚀 ${lessonTitle}

> Completed with **LearnOps**

---

## 📋 Lesson Information

| Item | Value |
|------|-------|
| Status | ✅ Completed |
| Completed | ${completedAt} |
| Difficulty | ${difficulty} |
| Time Spent | ${Math.round(timeSpentMinutes)} minutes |
| Score | ${score}% |

---

## ✅ Lab Tasks

${taskList}

---

## 📖 Lesson Summary

This lesson has been successfully completed through the LearnOps interactive DevOps platform.

The learner finished all required exercises and demonstrated understanding of the concepts covered in this lesson.

---

## 🏁 Completion

✔ Lesson Passed

Generated automatically by **LearnOps**

---
`;
  },
};