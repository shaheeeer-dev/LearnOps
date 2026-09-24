import { Router, Request, Response, NextFunction } from 'express';
import { query, queryOne } from '../config/database';
import { requireAuth } from '../middleware/auth';
import { createError } from '../middleware/errorHandler';
import { findLessonDirectory } from '../utils/lessons';
import { XP } from '../utils/xp';

import { requireLessonAccess } from '../services/lesson-access.service';

const router = Router();

// ─── Routes ──────────────────────────────────────────────────────────────────

/**
 * GET /api/progress
 * Get full progress for the authenticated user
 */
router.get('/', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const progress = (await query(
      `SELECT
         lp.id,
         lp.lesson_id,
         l.slug,
         l.title,
         l.difficulty,
         l.estimated_time_minutes,
         lp.status,
         lp.score,
         lp.started_at,
         lp.completed_at,
         EXTRACT(EPOCH FROM (COALESCE(lp.completed_at, NOW()) - lp.started_at)) / 60 AS time_spent_minutes
       FROM lesson_progress lp
       JOIN lessons l ON l.id = lp.lesson_id
       WHERE lp.user_id = $1
       ORDER BY lp.started_at ASC`,
      [req.user!.userId]
    )) as any[];

    // Fetch lessons where user passed a challenge lab (scenarios)
    const passedChallenges = await query<{ lesson_id: string }>(
      `SELECT DISTINCT lesson_id FROM lab_submissions
       WHERE user_id = $1 AND status = 'passed' AND mode = 'challenge'`,
      [req.user!.userId]
    );
    const passedChallengeSet = new Set(passedChallenges.map((c) => c.lesson_id));

    let totalXp = 0;
    const progressWithXp = progress.map((p) => {
      let xpEarned = 0;

      // Quiz XP: score >= 80
      if (p.score != null && p.score >= 80) {
        xpEarned += XP.QUIZ;
      }

      // Lab XP: status === 'completed'
      if (p.status === 'completed') {
        xpEarned += XP.LAB;
      }

      // Challenge Lab (Scenario) XP: passed challenge mode submission
      if (passedChallengeSet.has(p.lesson_id)) {
        xpEarned += XP.SCENARIO;
      }

      totalXp += xpEarned;

      return {
        ...p,
        xp_earned: xpEarned,
      };
    });

    // Calculate daily active streak
    const activityDays = await query<{ activity_date: string }>(
      `SELECT DISTINCT DATE(started_at) as activity_date
       FROM (
         SELECT started_at FROM lesson_progress WHERE user_id = $1
         UNION ALL
         SELECT submitted_at as started_at FROM lab_submissions WHERE user_id = $1
       ) t
       WHERE started_at IS NOT NULL
       ORDER BY activity_date DESC`,
      [req.user!.userId]
    );

    let streak = 0;
    if (activityDays.length > 0) {
      const todayStr = new Date().toISOString().split('T')[0];
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split('T')[0];

      const latestDate = new Date(activityDays[0].activity_date).toISOString().split('T')[0];
      if (latestDate === todayStr || latestDate === yesterdayStr) {
        let curr = new Date(latestDate);
        for (const row of activityDays) {
          const dStr = new Date(row.activity_date).toISOString().split('T')[0];
          const currStr = curr.toISOString().split('T')[0];
          if (dStr === currStr) {
            streak++;
            curr.setDate(curr.getDate() - 1);
          } else {
            break;
          }
        }
      }
    }

    const totalLessons = await queryOne<{ count: string }>(
      'SELECT COUNT(*) as count FROM lessons'
    );

    const completed = progressWithXp.filter((p: any) => p.status === 'completed').length;

    res.json({
      success: true,
      summary: {
        totalLessons: Number(totalLessons?.count || 0),
        completed,
        inProgress: progressWithXp.filter((p: any) => p.status === 'in_progress').length,
        completionPercentage:
          totalLessons && Number(totalLessons.count) > 0
            ? Math.round((completed / Number(totalLessons.count)) * 100)
            : 0,
        totalXp,
        streak,
      },
      progress: progressWithXp,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/progress/:lessonSlug
 * Get progress for a specific lesson
 */
router.get('/:lessonSlug', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  const { lessonSlug } = req.params;

  try {
    const lesson = await queryOne<{ id: string }>(
      'SELECT id FROM lessons WHERE slug = $1',
      [lessonSlug]
    );
    if (!lesson) return next(createError('Lesson not found', 404, 'LESSON_NOT_FOUND'));

    const progress = await queryOne(
      `SELECT lp.*, ls.id as latest_session_id
       FROM lesson_progress lp
       LEFT JOIN lab_sessions ls ON ls.lesson_id = lp.lesson_id
         AND ls.user_id = lp.user_id AND ls.status = 'running'
       WHERE lp.user_id = $1 AND lp.lesson_id = $2`,
      [req.user!.userId, lesson.id]
    );

    const submissions = await query(
      `SELECT id, submitted_at, status, validation_output, score
       FROM lab_submissions
       WHERE user_id = $1 AND lesson_id = $2
       ORDER BY submitted_at DESC
       LIMIT 10`,
      [req.user!.userId, lesson.id]
    );

    res.json({
      success: true,
      progress: progress || null,
      submissions,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/progress/:lessonSlug/quiz
 * Submit quiz answers and record score
 */
router.post('/:lessonSlug/quiz', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  const { lessonSlug } = req.params;
  const { answers } = req.body as { answers?: Record<string, string> };

  if (!answers) return next(createError('answers is required', 400, 'VALIDATION_ERROR'));

  try {
    const lesson = await queryOne<{ id: string }>(
      'SELECT id FROM lessons WHERE slug = $1',
      [lessonSlug]
    );
    if (!lesson) return next(createError('Lesson not found', 404, 'LESSON_NOT_FOUND'));

    await requireLessonAccess(req.user!.userId, lesson.id);

    // Load quiz from disk to check answers
    const path = await import('path');
    const fs = await import('fs/promises');
    const lessonDir = (await findLessonDirectory(lessonSlug)) ?? path.join(__dirname, '../../lessons', lessonSlug);
    const quizPath = path.join(lessonDir, 'quiz.json');

    let quizData: { questions: Array<{ id: string; answer: string; points: number }> };
    try {
      quizData = JSON.parse(await fs.readFile(quizPath, 'utf-8'));
    } catch {
      return next(createError('Quiz not found for this lesson', 404, 'QUIZ_NOT_FOUND'));
    }

    let correct = 0;
    let total = 0;
    const results: Array<{ questionId: string; correct: boolean; points: number }> = [];

    for (const question of quizData.questions) {
      total += question.points;
      const userAnswer = answers[question.id]?.toLowerCase().trim();
      const isCorrect = userAnswer === question.answer.toLowerCase().trim();
      if (isCorrect) correct += question.points;
      results.push({ questionId: question.id, correct: isCorrect, points: question.points });
    }

    const score = total > 0 ? Math.round((correct / total) * 100) : 0;

    // Update progress with quiz score if no existing higher score
    await query(
      `INSERT INTO lesson_progress (id, user_id, lesson_id, status, started_at, score, quiz_passed)
       VALUES (gen_random_uuid(), $1, $2, 'in_progress', NOW(), $3, $3 >= 80)
       ON CONFLICT (user_id, lesson_id)
       DO UPDATE SET score = GREATEST(lesson_progress.score, $3),
                     quiz_passed = lesson_progress.quiz_passed OR ($3 >= 80)`,
      [req.user!.userId, lesson.id, score]
    );

    res.json({ success: true, score, correct, total, results });
  } catch (err) {
    next(err);
  }
});

export default router;
