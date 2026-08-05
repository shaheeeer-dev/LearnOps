"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const path_1 = __importDefault(require("path"));
const promises_1 = __importDefault(require("fs/promises"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const database_1 = require("../config/database");
const auth_1 = require("../middleware/auth");
const errorHandler_1 = require("../middleware/errorHandler");
const lessons_1 = require("../utils/lessons");
const router = (0, express_1.Router)();
async function getOptionalUserId(authHeader) {
    if (!authHeader?.startsWith('Bearer '))
        return null;
    try {
        const payload = jsonwebtoken_1.default.verify(authHeader.slice(7), process.env.JWT_SECRET);
        return payload.userId;
    }
    catch {
        return null;
    }
}
/** Safely parse a JSON string — returns undefined for empty or malformed input. */
function safeParseJson(raw, label) {
    const trimmed = raw.trim();
    if (!trimmed)
        return undefined;
    try {
        return JSON.parse(trimmed);
    }
    catch (err) {
        console.warn(`[lessons] Could not parse ${label}: ${err.message}`);
        return undefined;
    }
}
const DEFAULT_COURSE_ORDER = [
    'linux-fundamentals',
    'shell-scripting',
    'docker',
    'kubernetes',
    'ansible',
    'terraform',
    'aws',
    'jenkins',
    'git',
    'python',
];
function getCourseOrderRank(courseFolder) {
    const normalized = courseFolder.toLowerCase().replace(/^\d+[-_]?/, '');
    const index = DEFAULT_COURSE_ORDER.indexOf(normalized);
    return index !== -1 ? index : 999;
}
async function loadCourseLessons(userId) {
    const courseNames = (await (0, lessons_1.getDirectoryNames)(lessons_1.LESSONS_DIR)).sort((a, b) => {
        const rankA = getCourseOrderRank(a);
        const rankB = getCourseOrderRank(b);
        if (rankA !== rankB) {
            return rankA - rankB;
        }
        return (0, lessons_1.formatCourseTitle)(a).localeCompare((0, lessons_1.formatCourseTitle)(b));
    });
    const lessonDirectories = await Promise.all(courseNames.map(async (courseName) => {
        const coursePath = path_1.default.join(lessons_1.LESSONS_DIR, courseName);
        const lessonNames = (await (0, lessons_1.getDirectoryNames)(coursePath)).sort((a, b) => a.localeCompare(b));
        return {
            courseName,
            coursePath,
            lessonNames,
        };
    }));
    const allLessonSlugs = lessonDirectories.flatMap((course) => course.lessonNames);
    const lessons = allLessonSlugs.length > 0
        ? await (0, database_1.query)(`SELECT id, slug, title, topic, difficulty, estimated_time_minutes, created_at
         FROM lessons
         WHERE slug = ANY($1::text[])
         ORDER BY created_at ASC`, [allLessonSlugs])
        : [];
    const progressMap = new Map();
    if (userId) {
        const rows = await (0, database_1.query)(`SELECT lesson_id, status, score FROM lesson_progress WHERE user_id = $1`, [userId]);
        for (const row of rows) {
            progressMap.set(row.lesson_id, { status: row.status, score: row.score });
        }
    }
    const lessonsWithMeta = await Promise.all(lessons.map(async (lesson) => {
        const location = await (0, lessons_1.resolveLessonLocation)(lesson.slug);
        const prereqs = await (0, database_1.query)(`SELECT l2.slug as prerequisite_slug
         FROM lesson_prerequisites lp
         JOIN lessons l2 ON l2.id = lp.prerequisite_lesson_id
         WHERE lp.lesson_id = $1`, [lesson.id]);
        return {
            ...lesson,
            prerequisites: prereqs.map((p) => p.prerequisite_slug),
            progress: progressMap.get(lesson.id) ?? null,
            courseSlug: location?.courseSlug ?? null,
            courseTitle: location?.courseTitle ?? null,
        };
    }));
    const lessonWithMetaBySlug = new Map(lessonsWithMeta.map((lesson) => [lesson.slug, lesson]));
    return lessonDirectories
        .map((course) => {
        const courseLessons = course.lessonNames
            .map((lessonSlug) => lessonWithMetaBySlug.get(lessonSlug))
            .filter((lesson) => lesson !== undefined);
        const completedCount = courseLessons.filter((lesson) => lesson.progress?.status === 'completed').length;
        const inProgressCount = courseLessons.filter((lesson) => lesson.progress?.status === 'in_progress').length;
        const completedSet = new Set(lessonsWithMeta
            .filter((lesson) => lesson.progress?.status === 'completed')
            .map((lesson) => lesson.slug));
        const nextLesson = courseLessons.find((lesson) => lesson.progress?.status !== 'completed' &&
            lesson.prerequisites.every((prerequisite) => completedSet.has(prerequisite))) ?? courseLessons[0] ?? null;
        return {
            slug: course.courseName,
            title: (0, lessons_1.formatCourseTitle)(course.courseName),
            lessonCount: courseLessons.length,
            completedCount,
            inProgressCount,
            completionPercentage: courseLessons.length > 0
                ? Math.round((completedCount / courseLessons.length) * 100)
                : 0,
            nextLesson,
            lessons: courseLessons,
        };
    })
        .filter((course) => Boolean(course));
}
// ─── Routes ──────────────────────────────────────────────────────────────────
/**
 * GET /api/lessons/courses
 * List lesson courses grouped by top-level folder.
 */
router.get('/courses', async (req, res, next) => {
    try {
        const userId = await getOptionalUserId(req.headers.authorization);
        const courses = await loadCourseLessons(userId);
        res.json({ success: true, courses });
    }
    catch (err) {
        next(err);
    }
});
/**
 * GET /api/lessons
 * List all lessons with prerequisite info and user progress (if authenticated)
 */
router.get('/', async (req, res, next) => {
    try {
        const userId = await getOptionalUserId(req.headers.authorization);
        const lessons = await (0, database_1.query)(`SELECT id, slug, title, topic, difficulty, estimated_time_minutes, created_at
       FROM lessons
       ORDER BY created_at ASC`);
        const progressMap = new Map();
        if (userId) {
            const rows = await (0, database_1.query)(`SELECT lesson_id, status, score FROM lesson_progress WHERE user_id = $1`, [userId]);
            for (const row of rows) {
                progressMap.set(row.lesson_id, { status: row.status, score: row.score });
            }
        }
        const lessonsWithMeta = await Promise.all(lessons.map(async (lesson) => {
            const prereqs = await (0, database_1.query)(`SELECT l2.slug as prerequisite_slug
           FROM lesson_prerequisites lp
           JOIN lessons l2 ON l2.id = lp.prerequisite_lesson_id
           WHERE lp.lesson_id = $1`, [lesson.id]);
            const progress = progressMap.get(lesson.id) ?? null;
            return {
                ...lesson,
                prerequisites: prereqs.map((p) => p.prerequisite_slug),
                progress,
            };
        }));
        res.json({ success: true, lessons: lessonsWithMeta });
    }
    catch (err) {
        next(err);
    }
});
/**
 * GET /api/lessons/:slug
 * Get full lesson detail including content, quiz, scenarios
 */
router.get('/:slug', async (req, res, next) => {
    const { slug } = req.params;
    try {
        const userId = await getOptionalUserId(req.headers.authorization);
        const lesson = await (0, database_1.queryOne)('SELECT * FROM lessons WHERE slug = $1', [slug]);
        if (!lesson)
            return next((0, errorHandler_1.createError)('Lesson not found', 404, 'LESSON_NOT_FOUND'));
        // Load content files from disk
        const location = await (0, lessons_1.resolveLessonLocation)(slug);
        const lessonDir = location?.lessonDir ?? path_1.default.join(lessons_1.LESSONS_DIR, slug);
        const [contentMd, quizJson, scenariosJson, metaJson] = await Promise.allSettled([
            promises_1.default.readFile(path_1.default.join(lessonDir, 'content.md'), 'utf-8'),
            promises_1.default.readFile(path_1.default.join(lessonDir, 'quiz.json'), 'utf-8'),
            promises_1.default.readFile(path_1.default.join(lessonDir, 'scenarios.json'), 'utf-8'),
            promises_1.default.readFile(path_1.default.join(lessonDir, 'metadata.json'), 'utf-8'),
        ]);
        const prereqs = await (0, database_1.query)(`SELECT l2.id as prerequisite_id, l2.slug as prerequisite_slug
       FROM lesson_prerequisites lp
       JOIN lessons l2 ON l2.id = lp.prerequisite_lesson_id
       WHERE lp.lesson_id = $1`, [lesson.id]);
        let progress = null;
        if (userId) {
            progress = await (0, database_1.queryOne)(`SELECT status, score FROM lesson_progress
         WHERE user_id = $1 AND lesson_id = $2`, [userId, lesson.id]);
        }
        const lessonData = {
            ...lesson,
            prerequisites: prereqs.map((p) => p.prerequisite_slug),
            progress,
            content: contentMd.status === 'fulfilled' ? contentMd.value : undefined,
            quiz: quizJson.status === 'fulfilled' ? safeParseJson(quizJson.value, 'quiz.json') : undefined,
            scenarios: scenariosJson.status === 'fulfilled' ? safeParseJson(scenariosJson.value, 'scenarios.json') : undefined,
            courseSlug: location?.courseSlug ?? null,
            courseTitle: location?.courseTitle ?? null,
        };
        // Merge filesystem metadata
        if (metaJson.status === 'fulfilled') {
            const meta = safeParseJson(metaJson.value, 'metadata.json');
            if (meta) {
                Object.assign(lessonData, {
                    learningObjectives: meta.learningObjectives,
                    labTasks: meta.labTasks,
                });
            }
        }
        res.json({ success: true, lesson: lessonData });
    }
    catch (err) {
        next(err);
    }
});
/**
 * GET /api/lessons/:slug/check-prerequisites
 * Check if authenticated user has completed all prerequisites for a lesson
 */
router.get('/:slug/check-prerequisites', auth_1.requireAuth, async (req, res, next) => {
    const { slug } = req.params;
    try {
        const lesson = await (0, database_1.queryOne)('SELECT id FROM lessons WHERE slug = $1', [slug]);
        if (!lesson)
            return next((0, errorHandler_1.createError)('Lesson not found', 404, 'LESSON_NOT_FOUND'));
        const prereqs = await (0, database_1.query)(`SELECT l2.id as prerequisite_id, l2.slug as prerequisite_slug
       FROM lesson_prerequisites lp
       JOIN lessons l2 ON l2.id = lp.prerequisite_lesson_id
       WHERE lp.lesson_id = $1`, [lesson.id]);
        if (prereqs.length === 0) {
            return res.json({ success: true, canAccess: true, missingPrerequisites: [] });
        }
        // Check which are completed
        const completedRows = await (0, database_1.query)(`SELECT lesson_id FROM lesson_progress
       WHERE user_id = $1 AND lesson_id = ANY($2::uuid[]) AND status = 'completed'`, [req.user.userId, prereqs.map((p) => p.prerequisite_id)]);
        const completedIds = new Set(completedRows.map((r) => r.lesson_id));
        const missing = prereqs
            .filter((p) => !completedIds.has(p.prerequisite_id))
            .map((p) => p.prerequisite_slug);
        res.json({
            success: true,
            canAccess: missing.length === 0,
            missingPrerequisites: missing,
        });
    }
    catch (err) {
        next(err);
    }
});
exports.default = router;
//# sourceMappingURL=lessons.js.map