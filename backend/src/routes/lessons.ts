import { Router, Request, Response, NextFunction } from 'express';
import path from 'path';
import fs from 'fs/promises';
import jwt from 'jsonwebtoken';
import { query, queryOne } from '../config/database';
import { requireAuth, JwtPayload } from '../middleware/auth';
import { createError } from '../middleware/errorHandler';

const router = Router();
const LESSONS_DIR = path.join(__dirname, '../../lessons');

// ─── Types ────────────────────────────────────────────────────────────────────
interface Lesson {
  id: string;
  slug: string;
  title: string;
  topic: string;
  difficulty: string;
  estimated_time_minutes: number;
  created_at: string;
}

interface LessonWithMeta extends Lesson {
  prerequisites: string[];
  progress?: { status: string; score: number | null } | null;
  content?: string;
  quiz?: unknown;
  scenarios?: unknown;
}

// ─── Routes ──────────────────────────────────────────────────────────────────

/**
 * GET /api/lessons
 * List all lessons with prerequisite info and user progress (if authenticated)
 */
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    let userId: string | null = null;
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      try {
        const payload = jwt.verify(authHeader.slice(7), process.env.JWT_SECRET!) as JwtPayload;
        userId = payload.userId;
      } catch {
        /* ignore invalid token for public listing */
      }
    }

    const lessons = await query<Lesson>(
      `SELECT id, slug, title, topic, difficulty, estimated_time_minutes, created_at
       FROM lessons
       ORDER BY created_at ASC`
    );

    const progressMap = new Map<string, { status: string; score: number | null }>();
    if (userId) {
      const rows = await query<{ lesson_id: string; status: string; score: number | null }>(
        `SELECT lesson_id, status, score FROM lesson_progress WHERE user_id = $1`,
        [userId]
      );
      for (const row of rows) {
        progressMap.set(row.lesson_id, { status: row.status, score: row.score });
      }
    }

    const lessonsWithMeta = await Promise.all(
      lessons.map(async (lesson) => {
        const prereqs = await query<{ prerequisite_slug: string }>(
          `SELECT l2.slug as prerequisite_slug
           FROM lesson_prerequisites lp
           JOIN lessons l2 ON l2.id = lp.prerequisite_lesson_id
           WHERE lp.lesson_id = $1`,
          [lesson.id]
        );

        const progress = progressMap.get(lesson.id) ?? null;

        return {
          ...lesson,
          prerequisites: prereqs.map((p) => p.prerequisite_slug),
          progress,
        };
      })
    );

    res.json({ success: true, lessons: lessonsWithMeta });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/lessons/:slug
 * Get full lesson detail including content, quiz, scenarios
 */
router.get('/:slug', async (req: Request, res: Response, next: NextFunction) => {
  const { slug } = req.params;

  try {
    let userId: string | null = null;
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      try {
        const payload = jwt.verify(authHeader.slice(7), process.env.JWT_SECRET!) as JwtPayload;
        userId = payload.userId;
      } catch {
        /* ignore invalid token for public lesson detail */
      }
    }

    const lesson = await queryOne<Lesson>(
      'SELECT * FROM lessons WHERE slug = $1',
      [slug]
    );

    if (!lesson) return next(createError('Lesson not found', 404, 'LESSON_NOT_FOUND'));

    // Load content files from disk
    const lessonDir = path.join(LESSONS_DIR, slug);
    const [contentMd, quizJson, scenariosJson, metaJson] = await Promise.allSettled([
      fs.readFile(path.join(lessonDir, 'content.md'), 'utf-8'),
      fs.readFile(path.join(lessonDir, 'quiz.json'), 'utf-8'),
      fs.readFile(path.join(lessonDir, 'scenarios.json'), 'utf-8'),
      fs.readFile(path.join(lessonDir, 'metadata.json'), 'utf-8'),
    ]);

    const prereqs = await query<{ prerequisite_id: string; prerequisite_slug: string }>(
      `SELECT l2.id as prerequisite_id, l2.slug as prerequisite_slug
       FROM lesson_prerequisites lp
       JOIN lessons l2 ON l2.id = lp.prerequisite_lesson_id
       WHERE lp.lesson_id = $1`,
      [lesson.id]
    );

    let progress = null;
    if (userId) {
      progress = await queryOne<{ status: string; score: number | null }>(
        `SELECT status, score FROM lesson_progress
         WHERE user_id = $1 AND lesson_id = $2`,
        [userId, lesson.id]
      );
    }

    const lessonData: LessonWithMeta = {
      ...lesson,
      prerequisites: prereqs.map((p) => p.prerequisite_slug),
      progress,
      content: contentMd.status === 'fulfilled' ? contentMd.value : undefined,
      quiz: quizJson.status === 'fulfilled' ? JSON.parse(quizJson.value) : undefined,
      scenarios: scenariosJson.status === 'fulfilled' ? JSON.parse(scenariosJson.value) : undefined,
    };

    // Merge filesystem metadata
    if (metaJson.status === 'fulfilled') {
      const meta = JSON.parse(metaJson.value);
      Object.assign(lessonData, {
        learningObjectives: meta.learningObjectives,
        labTasks: meta.labTasks,
      });
    }

    res.json({ success: true, lesson: lessonData });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/lessons/:slug/check-prerequisites
 * Check if authenticated user has completed all prerequisites for a lesson
 */
router.get('/:slug/check-prerequisites', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  const { slug } = req.params;

  try {
    const lesson = await queryOne<Lesson>('SELECT id FROM lessons WHERE slug = $1', [slug]);
    if (!lesson) return next(createError('Lesson not found', 404, 'LESSON_NOT_FOUND'));

    const prereqs = await query<{ prerequisite_id: string; prerequisite_slug: string }>(
      `SELECT l2.id as prerequisite_id, l2.slug as prerequisite_slug
       FROM lesson_prerequisites lp
       JOIN lessons l2 ON l2.id = lp.prerequisite_lesson_id
       WHERE lp.lesson_id = $1`,
      [lesson.id]
    );

    if (prereqs.length === 0) {
      return res.json({ success: true, canAccess: true, missingPrerequisites: [] });
    }

    // Check which are completed
    const completedRows = await query<{ lesson_id: string }>(
      `SELECT lesson_id FROM lesson_progress
       WHERE user_id = $1 AND lesson_id = ANY($2::uuid[]) AND status = 'completed'`,
      [req.user!.userId, prereqs.map((p) => p.prerequisite_id)]
    );
    const completedIds = new Set(completedRows.map((r) => r.lesson_id));
    const missing = prereqs
      .filter((p) => !completedIds.has(p.prerequisite_id))
      .map((p) => p.prerequisite_slug);

    res.json({
      success: true,
      canAccess: missing.length === 0,
      missingPrerequisites: missing,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
