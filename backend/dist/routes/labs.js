"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const uuid_1 = require("uuid");
const database_1 = require("../config/database");
const auth_1 = require("../middleware/auth");
const errorHandler_1 = require("../middleware/errorHandler");
const docker_service_1 = require("../services/docker.service");
const validation_service_1 = require("../services/validation.service");
const github_service_1 = require("../services/github.service");
const router = (0, express_1.Router)();
// ─── Routes ──────────────────────────────────────────────────────────────────
/**
 * POST /api/labs/start
 * Create and start an isolated Ubuntu container for a lesson lab
 */
router.post('/start', auth_1.requireAuth, async (req, res, next) => {
    const { lessonSlug, mode } = req.body;
    const labMode = mode === 'challenge' ? 'challenge' : 'standard';
    if (!lessonSlug)
        return next((0, errorHandler_1.createError)('lessonSlug is required', 400, 'VALIDATION_ERROR'));
    try {
        const lesson = await (0, database_1.queryOne)('SELECT id, slug, title FROM lessons WHERE slug = $1', [lessonSlug]);
        if (!lesson)
            return next((0, errorHandler_1.createError)('Lesson not found', 404, 'LESSON_NOT_FOUND'));
        // Check prerequisites
        const prereqCheck = await checkPrerequisites(req.user.userId, lesson.id);
        if (!prereqCheck.canAccess) {
            return next((0, errorHandler_1.createError)(`Prerequisites not met: ${prereqCheck.missing.join(', ')}`, 403, 'PREREQUISITES_NOT_MET'));
        }
        // Stop any existing active session for this user+lesson
        await cleanupExistingSession(req.user.userId, lesson.id);
        // Create lab session record
        const sessionId = (0, uuid_1.v4)();
        await (0, database_1.query)(`INSERT INTO lab_sessions (id, user_id, lesson_id, status, started_at)
       VALUES ($1, $2, $3, 'starting', NOW())`, [sessionId, req.user.userId, lesson.id]);
        // Start Docker container
        const containerId = await docker_service_1.dockerService.createLabContainer({
            sessionId,
            lessonSlug,
            userId: req.user.userId,
            mode: labMode,
        });
        // Update session with container ID
        await (0, database_1.query)(`UPDATE lab_sessions SET container_id = $1, status = 'running' WHERE id = $2`, [containerId, sessionId]);
        // Update lesson progress to in_progress (if not already completed)
        await (0, database_1.query)(`INSERT INTO lesson_progress (id, user_id, lesson_id, status, started_at)
       VALUES ($1, $2, $3, 'in_progress', NOW())
       ON CONFLICT (user_id, lesson_id)
       DO UPDATE SET status = CASE
         WHEN lesson_progress.status = 'completed' THEN 'completed'
         ELSE 'in_progress'
       END`, [(0, uuid_1.v4)(), req.user.userId, lesson.id]);
        res.json({
            success: true,
            sessionId,
            containerId,
            mode: labMode,
            message: 'Lab container started. Connect via WebSocket.',
        });
    }
    catch (err) {
        next(err);
    }
});
/**
 * POST /api/labs/validate
 * Run the lesson's validation script inside the container
 */
/**
 * GET /api/labs/active/:lessonSlug
 * Return the user's running lab session for a lesson (if any)
 */
router.get('/active/:lessonSlug', auth_1.requireAuth, async (req, res, next) => {
    const { lessonSlug } = req.params;
    try {
        const lesson = await (0, database_1.queryOne)('SELECT id FROM lessons WHERE slug = $1', [lessonSlug]);
        if (!lesson)
            return next((0, errorHandler_1.createError)('Lesson not found', 404, 'LESSON_NOT_FOUND'));
        const session = await (0, database_1.queryOne)(`SELECT id, container_id, status, started_at
       FROM lab_sessions
       WHERE user_id = $1 AND lesson_id = $2 AND status = 'running' AND container_id IS NOT NULL
       ORDER BY started_at DESC
       LIMIT 1`, [req.user.userId, lesson.id]);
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
    }
    catch (err) {
        next(err);
    }
});
router.post('/validate', auth_1.requireAuth, async (req, res, next) => {
    const { sessionId, mode } = req.body;
    const validationMode = mode === 'challenge' ? 'challenge' : 'standard';
    if (!sessionId)
        return next((0, errorHandler_1.createError)('sessionId is required', 400, 'VALIDATION_ERROR'));
    try {
        const session = await (0, database_1.queryOne)(`SELECT ls.*, l.slug as lesson_slug
       FROM lab_sessions ls
       JOIN lessons l ON l.id = ls.lesson_id
       WHERE ls.id = $1 AND ls.user_id = $2`, [sessionId, req.user.userId]);
        if (!session)
            return next((0, errorHandler_1.createError)('Lab session not found', 404, 'SESSION_NOT_FOUND'));
        if (session.status !== 'running' || !session.container_id) {
            return next((0, errorHandler_1.createError)('Lab session is not active', 400, 'SESSION_NOT_ACTIVE'));
        }
        const lessonSlug = session.lesson_slug;
        const result = await validation_service_1.validationService.validate({
            containerId: session.container_id,
            lessonSlug,
            mode: validationMode,
        });
        // Save submission (sanitize validation output before DB write)
        const submissionId = (0, uuid_1.v4)();
        const safeOutput = (result.output || '').replace(/\x00/g, '').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');
        await (0, database_1.query)(`INSERT INTO lab_submissions (id, user_id, lesson_id, submitted_at, status, score, validation_output)
       VALUES ($1, $2, $3, NOW(), $4, $5, $6)`, [submissionId, req.user.userId, session.lesson_id, result.passed ? 'passed' : 'failed', result.score, safeOutput]);
        let githubCommitUrl = null;
        if (result.passed && validationMode === 'standard') {
            const lessonInfo = await (0, database_1.queryOne)('SELECT title FROM lessons WHERE id = $1', [session.lesson_id]);
            const progressRow = await (0, database_1.queryOne)('SELECT started_at FROM lesson_progress WHERE user_id = $1 AND lesson_id = $2', [req.user.userId, session.lesson_id]);
            const timeSpentMinutes = progressRow?.started_at
                ? (Date.now() - new Date(progressRow.started_at).getTime()) / 60000
                : 0;
            const tasksCompleted = result.tasks.filter((t) => t.passed).map((t) => t.description);
            githubCommitUrl = await github_service_1.githubService.pushProgressCommit({
                userId: req.user.userId,
                lessonSlug,
                lessonTitle: lessonInfo?.title ?? lessonSlug,
                score: result.score,
                timeSpentMinutes,
                tasksCompleted,
            });
            if (githubCommitUrl) {
                await (0, database_1.query)('UPDATE lab_submissions SET github_commit_url = $1 WHERE id = $2', [githubCommitUrl, submissionId]);
            }
            // Mark lesson as complete
            await (0, database_1.query)(`UPDATE lesson_progress
         SET status = 'completed', completed_at = NOW(), score = $1
         WHERE user_id = $2 AND lesson_id = $3`, [result.score, req.user.userId, session.lesson_id]);
            // Stop container
            await docker_service_1.dockerService.destroyContainer(session.container_id);
            await (0, database_1.query)(`UPDATE lab_sessions SET status = 'stopped', ended_at = NOW() WHERE id = $1`, [sessionId]);
        }
        else if (result.passed && validationMode === 'challenge') {
            await docker_service_1.dockerService.destroyContainer(session.container_id);
            await (0, database_1.query)(`UPDATE lab_sessions SET status = 'stopped', ended_at = NOW() WHERE id = $1`, [sessionId]);
        }
        res.json({
            success: true,
            passed: result.passed,
            score: result.score,
            output: result.output,
            tasks: result.tasks,
            githubCommitUrl,
        });
    }
    catch (err) {
        next(err);
    }
});
/**
 * POST /api/labs/stop
 * Manually stop and destroy the lab container
 */
router.post('/stop', auth_1.requireAuth, async (req, res, next) => {
    const { sessionId } = req.body;
    if (!sessionId)
        return next((0, errorHandler_1.createError)('sessionId is required', 400, 'VALIDATION_ERROR'));
    try {
        const session = await (0, database_1.queryOne)('SELECT * FROM lab_sessions WHERE id = $1 AND user_id = $2', [sessionId, req.user.userId]);
        if (!session)
            return next((0, errorHandler_1.createError)('Lab session not found', 404, 'SESSION_NOT_FOUND'));
        if (session.container_id) {
            await docker_service_1.dockerService.destroyContainer(session.container_id);
        }
        await (0, database_1.query)(`UPDATE lab_sessions SET status = 'stopped' WHERE id = $1`, [sessionId]);
        res.json({ success: true, message: 'Lab stopped' });
    }
    catch (err) {
        next(err);
    }
});
// ─── Helpers ──────────────────────────────────────────────────────────────────
async function checkPrerequisites(userId, lessonId) {
    const prereqs = await (0, database_1.query)('SELECT prerequisite_lesson_id as prerequisite_id FROM lesson_prerequisites WHERE lesson_id = $1', [lessonId]);
    if (prereqs.length === 0)
        return { canAccess: true, missing: [] };
    const completedRows = await (0, database_1.query)(`SELECT lesson_id FROM lesson_progress
     WHERE user_id = $1 AND lesson_id = ANY($2::uuid[]) AND status = 'completed'`, [userId, prereqs.map((p) => p.prerequisite_id)]);
    const completedIds = new Set(completedRows.map((r) => r.lesson_id));
    const missing = prereqs
        .filter((p) => !completedIds.has(p.prerequisite_id))
        .map((p) => p.prerequisite_id);
    return { canAccess: missing.length === 0, missing };
}
async function cleanupExistingSession(userId, lessonId) {
    const existing = await (0, database_1.queryOne)(`SELECT * FROM lab_sessions WHERE user_id = $1 AND lesson_id = $2 AND status = 'running'`, [userId, lessonId]);
    if (existing?.container_id) {
        try {
            await docker_service_1.dockerService.destroyContainer(existing.container_id);
        }
        catch { /* ignore */ }
        await (0, database_1.query)(`UPDATE lab_sessions SET status = 'stopped' WHERE id = $1`, [existing.id]);
    }
}
exports.default = router;
//# sourceMappingURL=labs.js.map