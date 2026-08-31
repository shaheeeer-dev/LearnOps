import { Router, Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { query, queryOne } from '../config/database';
import { requireAuth, JwtPayload } from '../middleware/auth';
import { createError } from '../middleware/errorHandler';
import { dockerService } from '../services/docker.service';
import { validationService } from '../services/validation.service';
import { githubService } from '../services/github.service';

const router = Router();

async function getOptionalUserId(authHeader?: string): Promise<string | null> {
  if (!authHeader?.startsWith('Bearer ')) return null;
  try {
    const payload = jwt.verify(authHeader.slice(7), process.env.JWT_SECRET!) as JwtPayload;
    return payload.userId;
  } catch {
    return null;
  }
}

// ─── Types ────────────────────────────────────────────────────────────────────
interface LabSession {
  id: string;
  user_id: string;
  lesson_id: string;
  container_id: string | null;
  status: 'starting' | 'running' | 'stopped' | 'error';
  started_at: string;
}

// ─── Routes ──────────────────────────────────────────────────────────────────

/**
 * POST /api/labs/start
 * Create and start an isolated Ubuntu container for a lesson lab
 */
router.post('/start', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  const { lessonSlug, mode } = req.body as { lessonSlug?: string; mode?: 'standard' | 'challenge' };
  const labMode = mode === 'challenge' ? 'challenge' : 'standard';

  if (!lessonSlug) return next(createError('lessonSlug is required', 400, 'VALIDATION_ERROR'));

  try {
    const lesson = await queryOne<{ id: string; slug: string; title: string }>(
      'SELECT id, slug, title FROM lessons WHERE slug = $1',
      [lessonSlug]
    );
    if (!lesson) return next(createError('Lesson not found', 404, 'LESSON_NOT_FOUND'));

    // Check prerequisites
    const prereqCheck = await checkPrerequisites(req.user!.userId, lesson.id);
    if (!prereqCheck.canAccess) {
      return next(
        createError(
          `Prerequisites not met: ${prereqCheck.missing.join(', ')}`,
          403,
          'PREREQUISITES_NOT_MET'
        )
      );
    }

    // Stop any existing active session for this user+lesson
    await cleanupExistingSession(req.user!.userId, lesson.id);

    // Create lab session record
    const sessionId = uuidv4();
    await query(
      `INSERT INTO lab_sessions (id, user_id, lesson_id, status, started_at)
       VALUES ($1, $2, $3, 'starting', NOW())`,
      [sessionId, req.user!.userId, lesson.id]
    );

    // Start Docker container
    const containerId = await dockerService.createLabContainer({
      sessionId,
      lessonSlug,
      userId: req.user!.userId,
      mode: labMode,
    });

    // Update session with container ID
    await query(
      `UPDATE lab_sessions SET container_id = $1, status = 'running' WHERE id = $2`,
      [containerId, sessionId]
    );

    // Update lesson progress to in_progress (if not already completed)
    await query(
      `INSERT INTO lesson_progress (id, user_id, lesson_id, status, started_at)
       VALUES ($1, $2, $3, 'in_progress', NOW())
       ON CONFLICT (user_id, lesson_id)
       DO UPDATE SET status = CASE
         WHEN lesson_progress.status = 'completed' THEN 'completed'
         ELSE 'in_progress'
       END`,
      [uuidv4(), req.user!.userId, lesson.id]
    );

    res.json({
      success: true,
      sessionId,
      containerId,
      mode: labMode,
      message: 'Lab container started. Connect via WebSocket.',
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/labs/validate
 * Run the lesson's validation script inside the container
 */
/**
 * GET /api/labs/active/:lessonSlug
 * Return the user's running lab session for a lesson (if any, supports optional auth for guests)
 */
router.get('/active/:lessonSlug', async (req: Request, res: Response, next: NextFunction) => {
  const { lessonSlug } = req.params;

  try {
    const userId = await getOptionalUserId(req.headers.authorization);
    if (!userId) {
      return res.json({ success: true, active: false, session: null });
    }

    const lesson = await queryOne<{ id: string }>(
      'SELECT id FROM lessons WHERE slug = $1',
      [lessonSlug]
    );
    if (!lesson) return next(createError('Lesson not found', 404, 'LESSON_NOT_FOUND'));

    const session = await queryOne<LabSession>(
      `SELECT id, container_id, status, started_at
       FROM lab_sessions
       WHERE user_id = $1 AND lesson_id = $2 AND status = 'running' AND container_id IS NOT NULL
       ORDER BY started_at DESC
       LIMIT 1`,
      [userId, lesson.id]
    );

    if (!session) {
      return res.json({ success: true, active: false, session: null });
    }

    res.json({
      success: true,
      active: true,
      session: {
        sessionId: session.id,
        containerId: session.container_id,
        status: session.status,
        startedAt: session.started_at,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/validate', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  const { sessionId, mode } = req.body as { sessionId?: string; mode?: 'standard' | 'challenge' };
  const validationMode = mode === 'challenge' ? 'challenge' : 'standard';

  if (!sessionId) return next(createError('sessionId is required', 400, 'VALIDATION_ERROR'));

  try {
    const session = await queryOne<LabSession>(
      `SELECT ls.*, l.slug as lesson_slug
       FROM lab_sessions ls
       JOIN lessons l ON l.id = ls.lesson_id
       WHERE ls.id = $1 AND ls.user_id = $2`,
      [sessionId, req.user!.userId]
    );

    if (!session) return next(createError('Lab session not found', 404, 'SESSION_NOT_FOUND'));
    if (session.status !== 'running' || !session.container_id) {
      return next(createError('Lab session is not active', 400, 'SESSION_NOT_ACTIVE'));
    }

    const lessonSlug = (session as LabSession & { lesson_slug: string }).lesson_slug;

    const result = await validationService.validate({
      containerId: session.container_id,
      lessonSlug,
      mode: validationMode,
    });

    // Save submission (sanitize validation output before DB write)
    const submissionId = uuidv4();
    const safeOutput = (result.output || '').replace(/\x00/g, '').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');
    await query(
      `INSERT INTO lab_submissions (id, user_id, lesson_id, submitted_at, status, score, mode, validation_output)
       VALUES ($1, $2, $3, NOW(), $4, $5, $6, $7)`,
      [submissionId, req.user!.userId, session.lesson_id, result.passed ? 'passed' : 'failed', result.score, validationMode, safeOutput]
    );

    let githubCommitUrl: string | null = null;

    if (result.passed && validationMode === 'standard') {
      const lessonInfo = await queryOne<{ title: string }>(
        'SELECT title FROM lessons WHERE id = $1',
        [session.lesson_id]
      );

      const progressRow = await queryOne<{ started_at: string }>(
        'SELECT started_at FROM lesson_progress WHERE user_id = $1 AND lesson_id = $2',
        [req.user!.userId, session.lesson_id]
      );

      const timeSpentMinutes = progressRow?.started_at
        ? (Date.now() - new Date(progressRow.started_at).getTime()) / 60000
        : 0;

      const tasksCompleted = result.tasks.filter((t) => t.passed).map((t) => t.description);

      const pushResult = await githubService.pushProgressCommit({
        userId: req.user!.userId,
        lessonSlug,
        lessonTitle: lessonInfo?.title ?? lessonSlug,
        score: result.score,
        timeSpentMinutes,
        tasksCompleted,
      });
      githubCommitUrl = pushResult.commitUrl;

      if (githubCommitUrl) {
        await query(
          'UPDATE lab_submissions SET github_commit_url = $1 WHERE id = $2',
          [githubCommitUrl, submissionId]
        );
      }

      // Mark lesson as complete
      await query(
        `UPDATE lesson_progress
         SET status = 'completed', completed_at = NOW(), score = $1
         WHERE user_id = $2 AND lesson_id = $3`,
        [result.score, req.user!.userId, session.lesson_id]
      );

      // Stop container
      await dockerService.destroyContainer(session.container_id);
      await query(
        `UPDATE lab_sessions SET status = 'stopped', ended_at = NOW() WHERE id = $1`,
        [sessionId]
      );
    } else if (result.passed && validationMode === 'challenge') {
      await dockerService.destroyContainer(session.container_id);
      await query(
        `UPDATE lab_sessions SET status = 'stopped', ended_at = NOW() WHERE id = $1`,
        [sessionId]
      );
    }

    res.json({
      success: true,
      passed: result.passed,
      score: result.score,
      output: result.output,
      tasks: result.tasks,
      githubCommitUrl,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/labs/stop
 * Manually stop and destroy the lab container
 */
router.post('/stop', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  const { sessionId } = req.body as { sessionId?: string };

  if (!sessionId) return next(createError('sessionId is required', 400, 'VALIDATION_ERROR'));

  try {
    const session = await queryOne<LabSession>(
      'SELECT * FROM lab_sessions WHERE id = $1 AND user_id = $2',
      [sessionId, req.user!.userId]
    );

    if (!session) return next(createError('Lab session not found', 404, 'SESSION_NOT_FOUND'));

    if (session.container_id) {
      await dockerService.destroyContainer(session.container_id);
    }

    await query(
      `UPDATE lab_sessions SET status = 'stopped' WHERE id = $1`,
      [sessionId]
    );

    res.json({ success: true, message: 'Lab stopped' });
  } catch (err) {
    next(err);
  }
});

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function checkPrerequisites(userId: string, lessonId: string) {
  const prereqs = await query<{ prerequisite_id: string }>(
    'SELECT prerequisite_lesson_id as prerequisite_id FROM lesson_prerequisites WHERE lesson_id = $1',
    [lessonId]
  );

  if (prereqs.length === 0) return { canAccess: true, missing: [] };

  const completedRows = await query<{ lesson_id: string }>(
    `SELECT lesson_id FROM lesson_progress
     WHERE user_id = $1 AND lesson_id = ANY($2::uuid[]) AND status = 'completed'`,
    [userId, prereqs.map((p) => p.prerequisite_id)]
  );
  const completedIds = new Set(completedRows.map((r) => r.lesson_id));
  const missing = prereqs
    .filter((p) => !completedIds.has(p.prerequisite_id))
    .map((p) => p.prerequisite_id);

  return { canAccess: missing.length === 0, missing };
}

async function cleanupExistingSession(userId: string, lessonId: string) {
  const existing = await queryOne<LabSession>(
    `SELECT * FROM lab_sessions WHERE user_id = $1 AND lesson_id = $2 AND status = 'running'`,
    [userId, lessonId]
  );
  if (existing?.container_id) {
    try {
      await dockerService.destroyContainer(existing.container_id);
    } catch { /* ignore */ }
    await query(`UPDATE lab_sessions SET status = 'stopped' WHERE id = $1`, [existing.id]);
  }
}

export default router;
