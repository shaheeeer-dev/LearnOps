"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const database_1 = require("../config/database");
const auth_1 = require("../middleware/auth");
const errorHandler_1 = require("../middleware/errorHandler");
const lessons_1 = require("../utils/lessons");
const router = (0, express_1.Router)();
// ─── Routes ──────────────────────────────────────────────────────────────────
/**
 * GET /api/progress
 * Get full progress for the authenticated user
 */
router.get('/', auth_1.requireAuth, async (req, res, next) => {
    try {
        const progress = (await (0, database_1.query)(`SELECT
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
       ORDER BY lp.started_at ASC`, [req.user.userId]));
        const totalLessons = await (0, database_1.queryOne)('SELECT COUNT(*) as count FROM lessons');
        const completed = progress.filter((p) => p.status === 'completed').length;
        res.json({
            success: true,
            summary: {
                totalLessons: Number(totalLessons?.count || 0),
                completed,
                inProgress: progress.filter((p) => p.status === 'in_progress').length,
                completionPercentage: totalLessons && Number(totalLessons.count) > 0
                    ? Math.round((completed / Number(totalLessons.count)) * 100)
                    : 0,
            },
            progress,
        });
    }
    catch (err) {
        next(err);
    }
});
/**
 * GET /api/progress/:lessonSlug
 * Get progress for a specific lesson
 */
router.get('/:lessonSlug', auth_1.requireAuth, async (req, res, next) => {
    const { lessonSlug } = req.params;
    try {
        const lesson = await (0, database_1.queryOne)('SELECT id FROM lessons WHERE slug = $1', [lessonSlug]);
        if (!lesson)
            return next((0, errorHandler_1.createError)('Lesson not found', 404, 'LESSON_NOT_FOUND'));
        const progress = await (0, database_1.queryOne)(`SELECT lp.*, ls.id as latest_session_id
       FROM lesson_progress lp
       LEFT JOIN lab_sessions ls ON ls.lesson_id = lp.lesson_id
         AND ls.user_id = lp.user_id AND ls.status = 'running'
       WHERE lp.user_id = $1 AND lp.lesson_id = $2`, [req.user.userId, lesson.id]);
        const submissions = await (0, database_1.query)(`SELECT id, submitted_at, status, validation_output, score
       FROM lab_submissions
       WHERE user_id = $1 AND lesson_id = $2
       ORDER BY submitted_at DESC
       LIMIT 10`, [req.user.userId, lesson.id]);
        res.json({
            success: true,
            progress: progress || null,
            submissions,
        });
    }
    catch (err) {
        next(err);
    }
});
/**
 * POST /api/progress/:lessonSlug/quiz
 * Submit quiz answers and record score
 */
router.post('/:lessonSlug/quiz', auth_1.requireAuth, async (req, res, next) => {
    const { lessonSlug } = req.params;
    const { answers } = req.body;
    if (!answers)
        return next((0, errorHandler_1.createError)('answers is required', 400, 'VALIDATION_ERROR'));
    try {
        const lesson = await (0, database_1.queryOne)('SELECT id FROM lessons WHERE slug = $1', [lessonSlug]);
        if (!lesson)
            return next((0, errorHandler_1.createError)('Lesson not found', 404, 'LESSON_NOT_FOUND'));
        // Load quiz from disk to check answers
        const path = await Promise.resolve().then(() => __importStar(require('path')));
        const fs = await Promise.resolve().then(() => __importStar(require('fs/promises')));
        const lessonDir = (await (0, lessons_1.findLessonDirectory)(lessonSlug)) ?? path.join(__dirname, '../../lessons', lessonSlug);
        const quizPath = path.join(lessonDir, 'quiz.json');
        let quizData;
        try {
            quizData = JSON.parse(await fs.readFile(quizPath, 'utf-8'));
        }
        catch {
            return next((0, errorHandler_1.createError)('Quiz not found for this lesson', 404, 'QUIZ_NOT_FOUND'));
        }
        let correct = 0;
        let total = 0;
        const results = [];
        for (const question of quizData.questions) {
            total += question.points;
            const userAnswer = answers[question.id]?.toLowerCase().trim();
            const isCorrect = userAnswer === question.answer.toLowerCase().trim();
            if (isCorrect)
                correct += question.points;
            results.push({ questionId: question.id, correct: isCorrect, points: question.points });
        }
        const score = total > 0 ? Math.round((correct / total) * 100) : 0;
        // Update progress with quiz score if no existing higher score
        await (0, database_1.query)(`INSERT INTO lesson_progress (id, user_id, lesson_id, status, started_at, score)
       VALUES (gen_random_uuid(), $1, $2, 'in_progress', NOW(), $3)
       ON CONFLICT (user_id, lesson_id)
       DO UPDATE SET score = GREATEST(lesson_progress.score, $3)`, [req.user.userId, lesson.id, score]);
        res.json({ success: true, score, correct, total, results });
    }
    catch (err) {
        next(err);
    }
});
exports.default = router;
//# sourceMappingURL=progress.js.map