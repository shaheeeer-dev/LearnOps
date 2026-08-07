/**
 * Canonical XP reward values — single source of truth for the entire codebase.
 * These constants are used by every backend route and are also embedded in
 * lesson API responses so the frontend never has to hard-code them.
 */
export const XP = {
  /** Awarded when a quiz is passed (score >= passing threshold) */
  QUIZ: 30,
  /** Awarded when the standard interactive lab is completed */
  LAB: 50,
  /** Awarded when the Challenge Lab (scenario mode) is passed */
  SCENARIO: 100,
} as const;

/** Total XP earnable for a fully-completed lesson (all three components) */
export const LESSON_TOTAL_XP = XP.QUIZ + XP.LAB + XP.SCENARIO; // 180
