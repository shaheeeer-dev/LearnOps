import { query } from '../config/database';
import { createError } from '../middleware/errorHandler';

/** A single prerequisite policy for interactive activities; study notes are public. */
export async function checkPrerequisites(userId: string | null, lessonId: string) {
  const prerequisites = await query<{ prerequisite_id: string; prerequisite_slug: string }>(
    `SELECT l.id AS prerequisite_id, l.slug AS prerequisite_slug
     FROM lesson_prerequisites lp
     JOIN lessons l ON l.id = lp.prerequisite_lesson_id
     WHERE lp.lesson_id = $1`,
    [lessonId]
  );
  const completed = userId && prerequisites.length > 0
    ? await query<{ lesson_id: string }>(
      `SELECT lesson_id FROM lesson_progress
       WHERE user_id = $1 AND lesson_id = ANY($2::uuid[]) AND status = 'completed' AND quiz_passed = TRUE`,
      [userId, prerequisites.map((p) => p.prerequisite_id)]
    )
    : [];
  const completedIds = new Set(completed.map((row) => row.lesson_id));
  const missingPrerequisites = prerequisites
    .filter((p) => !completedIds.has(p.prerequisite_id))
    .map((p) => p.prerequisite_slug);
  return { canAccess: missingPrerequisites.length === 0, missingPrerequisites };
}

export async function requireLessonAccess(userId: string | null, lessonId: string) {
  const access = await checkPrerequisites(userId, lessonId);
  if (!access.canAccess) {
    throw createError(
      `Complete these prerequisite lessons first: ${access.missingPrerequisites.join(', ')}`,
      403,
      'PREREQUISITES_NOT_MET'
    );
  }
}
