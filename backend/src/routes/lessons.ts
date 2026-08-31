interface CourseLesson extends Lesson {
  prerequisites: string[];
  progress: { status: string; score: number | null } | null;
}
import { Router, Request, Response, NextFunction } from 'express';
import path from 'path';
import fs from 'fs/promises';
import jwt from 'jsonwebtoken';
import { query, queryOne } from '../config/database';
import { requireAuth, JwtPayload } from '../middleware/auth';
import { createError } from '../middleware/errorHandler';
import { LESSONS_DIR, formatCourseTitle, getDirectoryNames, resolveLessonLocation } from '../utils/lessons';
import { XP, LESSON_TOTAL_XP } from '../utils/xp';

const router = Router();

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
  xp: { quiz: number; lab: number; scenario: number; total: number };
  content?: string;
  quiz?: unknown;
  scenarios?: unknown;
  courseSlug?: string | null;
  courseTitle?: string | null;
}

interface CourseLesson extends LessonWithMeta {
  courseSlug: string | null;
  courseTitle: string | null;
}

interface CourseSummary {
  slug: string;
  title: string;
  lessonCount: number;
  completedCount: number;
  inProgressCount: number;
  completionPercentage: number;
  nextLesson: CourseLesson | null;
  lessons: CourseLesson[];
}

async function getOptionalUserId(authHeader?: string): Promise<string | null> {
  if (!authHeader?.startsWith('Bearer ')) return null;

  try {
    const payload = jwt.verify(authHeader.slice(7), process.env.JWT_SECRET!) as JwtPayload;
    return payload.userId;
  } catch {
    return null;
  }
}

/** Safely parse a JSON string — returns undefined for empty or malformed input. */
function safeParseJson(raw: string, label: string): unknown | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  try {
    return JSON.parse(trimmed);
  } catch (err) {
    console.warn(`[lessons] Could not parse ${label}: ${(err as Error).message}`);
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

function getCourseOrderRank(courseFolder: string): number {
  const normalized = courseFolder.toLowerCase().replace(/^\d+[-_]?/, '');
  const index = DEFAULT_COURSE_ORDER.indexOf(normalized);
  return index !== -1 ? index : 999;
}

async function loadCourseLessons(userId: string | null) {
  const courseNames = (await getDirectoryNames(LESSONS_DIR)).sort((a, b) => {
    const rankA = getCourseOrderRank(a);
    const rankB = getCourseOrderRank(b);
    if (rankA !== rankB) {
      return rankA - rankB;
    }
    return formatCourseTitle(a).localeCompare(formatCourseTitle(b));
  });

  const lessonDirectories = await Promise.all(
    courseNames.map(async (courseName) => {
      const coursePath = path.join(LESSONS_DIR, courseName);
      const lessonNames = (await getDirectoryNames(coursePath)).sort((a, b) => a.localeCompare(b));

      return {
        courseName,
        coursePath,
        lessonNames,
      };
    })
  );

  const allLessonSlugs = lessonDirectories.flatMap((course) => course.lessonNames);

  const lessons = allLessonSlugs.length > 0
    ? await query<Lesson>(
      `SELECT id, slug, title, topic, difficulty, estimated_time_minutes, created_at
         FROM lessons
         WHERE slug = ANY($1::text[])
         ORDER BY created_at ASC`,
      [allLessonSlugs]
    )
    : [];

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

  // Batch-fetch all prerequisites in a single query to avoid N+1 and
  // to guarantee deterministic ordering (no concurrent query races).
  const lessonIds = lessons.map((l) => l.id);
  const allPrereqs = lessonIds.length > 0
    ? await query<{ lesson_id: string; prerequisite_slug: string }>(
        `SELECT lp.lesson_id, l2.slug AS prerequisite_slug
         FROM lesson_prerequisites lp
         JOIN lessons l2 ON l2.id = lp.prerequisite_lesson_id
         WHERE lp.lesson_id = ANY($1::uuid[])`,
        [lessonIds]
      )
    : [];

  const prereqsByLessonId = new Map<string, string[]>();
  for (const row of allPrereqs) {
    const existing = prereqsByLessonId.get(row.lesson_id) ?? [];
    existing.push(row.prerequisite_slug);
    prereqsByLessonId.set(row.lesson_id, existing);
  }

  const lessonsWithMeta: CourseLesson[] = await Promise.all(
    lessons.map(async (lesson) => {
      const location = await resolveLessonLocation(lesson.slug);

      return {
        ...lesson,
        prerequisites: prereqsByLessonId.get(lesson.id) ?? [],
        progress: progressMap.get(lesson.id) ?? null,
        xp: { quiz: XP.QUIZ, lab: XP.LAB, scenario: XP.SCENARIO, total: LESSON_TOTAL_XP },
        courseSlug: location?.courseSlug ?? null,
        courseTitle: location?.courseTitle ?? null,
      };
    })
  );

  const lessonWithMetaBySlug = new Map(
    lessonsWithMeta.map((lesson) => [lesson.slug, lesson])
  );

  return lessonDirectories
    .map<CourseSummary | null>((course) => {
      const courseLessons = course.lessonNames
        .map((lessonSlug) => lessonWithMetaBySlug.get(lessonSlug))
        .filter((lesson): lesson is CourseLesson => lesson !== undefined);

      const completedCount = courseLessons.filter((lesson) => lesson.progress?.status === 'completed').length;
      const inProgressCount = courseLessons.filter((lesson) => lesson.progress?.status === 'in_progress').length;
      const completedSet = new Set(
        lessonsWithMeta
          .filter((lesson) => lesson.progress?.status === 'completed')
          .map((lesson) => lesson.slug)
      );

      const nextLesson =
        courseLessons.find(
          (lesson) =>
            lesson.progress?.status !== 'completed' &&
            lesson.prerequisites.every((prerequisite) => completedSet.has(prerequisite))
        ) ?? courseLessons[0] ?? null;

      return {
        slug: course.courseName,
        title: formatCourseTitle(course.courseName),
        lessonCount: courseLessons.length,
        completedCount,
        inProgressCount,
        completionPercentage:
          courseLessons.length > 0
            ? Math.round((completedCount / courseLessons.length) * 100)
            : 0,
        nextLesson,
        lessons: courseLessons,
      };
    })
    .filter((course): course is CourseSummary => Boolean(course));
}

// ─── Routes ──────────────────────────────────────────────────────────────────

/**
 * GET /api/lessons/courses
 * List lesson courses grouped by top-level folder.
 */
router.get('/courses', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = await getOptionalUserId(req.headers.authorization);
    const courses = await loadCourseLessons(userId);

    res.json({ success: true, courses });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/lessons
 * List all lessons with prerequisite info and user progress (if authenticated)
 */
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = await getOptionalUserId(req.headers.authorization);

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
          xp: { quiz: XP.QUIZ, lab: XP.LAB, scenario: XP.SCENARIO, total: LESSON_TOTAL_XP },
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
    const userId = await getOptionalUserId(req.headers.authorization);

    const lesson = await queryOne<Lesson>(
      'SELECT * FROM lessons WHERE slug = $1',
      [slug]
    );

    if (!lesson) return next(createError('Lesson not found', 404, 'LESSON_NOT_FOUND'));

    // Load content files from disk
    const location = await resolveLessonLocation(slug);
    const lessonDir = location?.lessonDir ?? path.join(LESSONS_DIR, slug);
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
      xp: { quiz: XP.QUIZ, lab: XP.LAB, scenario: XP.SCENARIO, total: LESSON_TOTAL_XP },
      content: contentMd.status === 'fulfilled' ? contentMd.value : undefined,
      quiz: quizJson.status === 'fulfilled' ? safeParseJson(quizJson.value, 'quiz.json') : undefined,
      scenarios: scenariosJson.status === 'fulfilled' ? safeParseJson(scenariosJson.value, 'scenarios.json') : undefined,
      courseSlug: location?.courseSlug ?? null,
      courseTitle: location?.courseTitle ?? null,
    };

    // Merge filesystem metadata
    if (metaJson.status === 'fulfilled') {
      const meta = safeParseJson(metaJson.value, 'metadata.json') as Record<string, unknown> | undefined;
      if (meta) {
        Object.assign(lessonData, {
          learningObjectives: meta.learningObjectives,
          labTasks: meta.labTasks,
        });
      }
    }

    res.json({ success: true, lesson: lessonData });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/lessons/:slug/check-prerequisites
 * Check if user has completed all prerequisites for a lesson (optional auth for guests)
 */
router.get('/:slug/check-prerequisites', async (req: Request, res: Response, next: NextFunction) => {
  const { slug } = req.params;

  try {
    const userId = await getOptionalUserId(req.headers.authorization);

    const lesson = await queryOne<Lesson>('SELECT id FROM lessons WHERE slug = $1', [slug]);
    if (!lesson) return next(createError('Lesson not found', 404, 'LESSON_NOT_FOUND'));

    const prereqs = await query<{ prerequisite_id: string; prerequisite_slug: string }>(
      `SELECT l2.id as prerequisite_id, l2.slug as prerequisite_slug
       FROM lesson_prerequisites lp
       JOIN lessons l2 ON l2.id = lp.prerequisite_lesson_id
       WHERE lp.lesson_id = $1`,
      [lesson.id]
    );

    if (prereqs.length === 0 || !userId) {
      return res.json({ success: true, canAccess: true, missingPrerequisites: [] });
    }

    // Check which are completed
    const completedRows = await query<{ lesson_id: string }>(
      `SELECT lesson_id FROM lesson_progress
       WHERE user_id = $1 AND lesson_id = ANY($2::uuid[]) AND status = 'completed'`,
      [userId, prereqs.map((p) => p.prerequisite_id)]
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
