/**
 * Regression tests for quiz scoring.
 *
 * Covers:
 *  1. Pure score-math unit tests (no I/O).
 *  2. POST /api/progress/:slug/quiz round-trip via supertest.
 *  3. Guards the "100/5" regression — the stored value must be a 0-100
 *     normalised percentage, not a raw correct count or un-normalised ratio.
 */

// ─── Mocks (must be before any require/import that touches these modules) ──────

jest.mock('../src/config/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

jest.mock('../src/config/database', () => ({
  pool: { query: jest.fn().mockResolvedValue({ rows: [] }) },
  query: jest.fn(),
  queryOne: jest.fn(),
}));

jest.mock('../src/config/redis', () => ({
  redisClient: {
    ping: jest.fn().mockResolvedValue('PONG'),
    get: jest.fn().mockResolvedValue(null),
    set: jest.fn().mockResolvedValue('OK'),
    del: jest.fn().mockResolvedValue(1),
  },
  redisSet: jest.fn().mockResolvedValue(undefined),
  redisGet: jest.fn().mockResolvedValue(null),
  redisDel: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('../src/services/docker.service', () => ({
  dockerService: {
    createLabContainer: jest.fn().mockResolvedValue('mock-container-id'),
    destroyContainer: jest.fn().mockResolvedValue(undefined),
    resetInactivityTimer: jest.fn(),
  },
}));

jest.mock('../src/services/validation.service', () => ({
  validationService: { validate: jest.fn() },
}));

jest.mock('../src/services/github.service', () => ({
  githubService: { pushProgressCommit: jest.fn().mockResolvedValue(null) },
}));

// ─── Helpers ──────────────────────────────────────────────────────────────────

import request from 'supertest';
import express from 'express';
import jwt from 'jsonwebtoken';
import path from 'path';
import os from 'os';
import fs from 'fs/promises';

const JWT_SECRET = 'test_secret_minimum_32_characters_long_for_tests';
process.env.JWT_SECRET = JWT_SECRET;
process.env.NODE_ENV = 'test';

function makeToken(userId = 'user-uuid-1234') {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '1h' });
}

function authHeader(userId = 'user-uuid-1234') {
  return { Authorization: `Bearer ${makeToken(userId)}` };
}

// ─── 1. Pure score-math unit tests ────────────────────────────────────────────

/**
 * Mirrors the exact formula used in backend/src/routes/progress.ts:
 *   const score = total > 0 ? Math.round((correct / total) * 100) : 0;
 *
 * And the display formula used in frontend/src/components/quiz/QuizResult.tsx:
 *   const percentage = Math.round((score / total) * 100);
 * where `score` is the raw correct count (after the QuizPanel fix).
 */
describe('Quiz score math – unit', () => {
  function backendScore(correct: number, total: number): number {
    return total > 0 ? Math.round((correct / total) * 100) : 0;
  }

  function frontendPercentage(correctCount: number, totalQuestions: number): number {
    return Math.round((correctCount / totalQuestions) * 100);
  }

  it('5/5 correct → score=100, percentage=100%', () => {
    expect(backendScore(5, 5)).toBe(100);
    expect(frontendPercentage(5, 5)).toBe(100);
  });

  it('4/5 correct → score=80, percentage=80%', () => {
    expect(backendScore(4, 5)).toBe(80);
    expect(frontendPercentage(4, 5)).toBe(80);
  });

  it('0/5 correct → score=0, percentage=0%', () => {
    expect(backendScore(0, 5)).toBe(0);
    expect(frontendPercentage(0, 5)).toBe(0);
  });

  it('1/3 correct → rounds to 33%', () => {
    expect(backendScore(1, 3)).toBe(33);
    expect(frontendPercentage(1, 3)).toBe(33);
  });

  it('zero questions → score=0 (no division by zero)', () => {
    expect(backendScore(0, 0)).toBe(0);
  });

  /**
   * REGRESSION: "100/5" bug.
   * The old QuizPanel passed `score` (a 0-100 %) to QuizResult which then
   * computed `Math.round((score / total) * 100)`.
   * E.g. (100 / 5) * 100 = 2000 — clearly wrong.
   *
   * After the fix, QuizPanel passes `correctAnswers` (raw count) to QuizResult,
   * so the formula stays correct: Math.round((5 / 5) * 100) = 100.
   */
  it('REGRESSION – passing raw count (5) not percentage (100) to QuizResult gives 100%', () => {
    const totalQuestions = 5;

    // OLD (broken): score was the 0-100 percentage, not the raw count
    const brokenDisplayPercentage = Math.round((100 / totalQuestions) * 100);
    expect(brokenDisplayPercentage).toBe(2000); // confirms the old bug produced 2000

    // NEW (fixed): score is the raw correct count
    const fixedDisplayPercentage = frontendPercentage(5, totalQuestions);
    expect(fixedDisplayPercentage).toBe(100);
  });

  it('REGRESSION – partial score: passing raw count (4) not percentage (80) gives 80%', () => {
    const totalQuestions = 5;

    // OLD: Math.round((80 / 5) * 100) = 1600
    const brokenDisplayPercentage = Math.round((80 / totalQuestions) * 100);
    expect(brokenDisplayPercentage).toBe(1600);

    // NEW: Math.round((4 / 5) * 100) = 80
    const fixedDisplayPercentage = frontendPercentage(4, totalQuestions);
    expect(fixedDisplayPercentage).toBe(80);
  });
});

// ─── 2. HTTP endpoint integration tests ───────────────────────────────────────

type QuizQuestion = { id: string; answer: string; points: number };

/** Writes a quiz.json to a temp dir and returns its path. */
async function makeTempQuizDir(questions: QuizQuestion[]): Promise<string> {
  const tmpDir = path.join(os.tmpdir(), `learnops-quiz-test-${Date.now()}`);
  await fs.mkdir(tmpDir, { recursive: true });
  await fs.writeFile(path.join(tmpDir, 'quiz.json'), JSON.stringify({ questions }));
  return tmpDir;
}

describe('POST /api/progress/:slug/quiz – integration', () => {
  let app: express.Express;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  function buildApp(tmpDir: string | null = null) {
    // Mock findLessonDirectory before requiring the router
    jest.mock('../src/utils/lessons', () => {
      const actual = jest.requireActual('../src/utils/lessons');
      return {
        ...actual,
        findLessonDirectory: tmpDir
          ? jest.fn().mockResolvedValue(tmpDir)
          : jest.fn().mockResolvedValue(null),
      };
    });

    const newApp = express();
    newApp.use(express.json());
    // Require fresh copy each time
    jest.resetModules();
    // Re-apply mocks after resetModules
    jest.mock('../src/config/logger', () => ({
      logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
    }));
    jest.mock('../src/config/database', () => ({
      pool: { query: jest.fn().mockResolvedValue({ rows: [] }) },
      query: jest.fn(),
      queryOne: jest.fn(),
    }));
    jest.mock('../src/config/redis', () => ({
      redisClient: { ping: jest.fn(), get: jest.fn(), set: jest.fn(), del: jest.fn() },
      redisSet: jest.fn(),
      redisGet: jest.fn(),
      redisDel: jest.fn(),
    }));
    jest.mock('../src/services/docker.service', () => ({
      dockerService: { createLabContainer: jest.fn(), destroyContainer: jest.fn(), resetInactivityTimer: jest.fn() },
    }));
    jest.mock('../src/services/validation.service', () => ({
      validationService: { validate: jest.fn() },
    }));
    jest.mock('../src/services/github.service', () => ({
      githubService: { pushProgressCommit: jest.fn() },
    }));
    if (tmpDir) {
      jest.mock('../src/utils/lessons', () => ({
        findLessonDirectory: jest.fn().mockResolvedValue(tmpDir),
      }));
    }

    const { default: progressRouter } = require('../src/routes/progress');
    newApp.use('/api/progress', progressRouter);
    const { errorHandler } = require('../src/middleware/errorHandler');
    newApp.use(errorHandler);
    return newApp;
  }

  it('returns 401 without auth token', async () => {
    app = buildApp(null);
    const res = await request(app)
      .post('/api/progress/some-lesson/quiz')
      .send({ answers: {} });
    expect(res.status).toBe(401);
  });

  it('returns 400 when answers field is missing', async () => {
    app = buildApp(null);
    const res = await request(app)
      .post('/api/progress/some-lesson/quiz')
      .set(authHeader())
      .send({});
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });

  it('all correct (3/3) → score=100, correct=3, total=3', async () => {
    const questions: QuizQuestion[] = [
      { id: 'q1', answer: 'yes', points: 1 },
      { id: 'q2', answer: 'no', points: 1 },
      { id: 'q3', answer: 'maybe', points: 1 },
    ];
    const tmpDir = await makeTempQuizDir(questions);

    try {
      app = buildApp(tmpDir);
      const { queryOne, query } = require('../src/config/database');
      (queryOne as jest.Mock).mockResolvedValueOnce({ id: 'lesson-uuid' });
      (query as jest.Mock).mockResolvedValueOnce([]);

      const res = await request(app)
        .post('/api/progress/test-lesson/quiz')
        .set(authHeader())
        .send({ answers: { q1: 'yes', q2: 'no', q3: 'maybe' } });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.score).toBe(100);
      expect(res.body.correct).toBe(3);
      expect(res.body.total).toBe(3);

      // score is a normalised percentage — must be in [0, 100]
      expect(res.body.score).toBeGreaterThanOrEqual(0);
      expect(res.body.score).toBeLessThanOrEqual(100);
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });

  it('none correct (0/2) → score=0', async () => {
    const questions: QuizQuestion[] = [
      { id: 'q1', answer: 'yes', points: 1 },
      { id: 'q2', answer: 'no', points: 1 },
    ];
    const tmpDir = await makeTempQuizDir(questions);

    try {
      app = buildApp(tmpDir);
      const { queryOne, query } = require('../src/config/database');
      (queryOne as jest.Mock).mockResolvedValueOnce({ id: 'lesson-uuid' });
      (query as jest.Mock).mockResolvedValueOnce([]);

      const res = await request(app)
        .post('/api/progress/test-lesson/quiz')
        .set(authHeader())
        .send({ answers: { q1: 'WRONG', q2: 'WRONG' } });

      expect(res.status).toBe(200);
      expect(res.body.score).toBe(0);
      expect(res.body.correct).toBe(0);
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });

  it('REGRESSION – 3/5 correct → score=60, not score=3 (raw count) or score=1600', async () => {
    const questions: QuizQuestion[] = [
      { id: 'q1', answer: 'a', points: 1 },
      { id: 'q2', answer: 'b', points: 1 },
      { id: 'q3', answer: 'c', points: 1 },
      { id: 'q4', answer: 'd', points: 1 },
      { id: 'q5', answer: 'e', points: 1 },
    ];
    const tmpDir = await makeTempQuizDir(questions);

    try {
      app = buildApp(tmpDir);
      const { queryOne, query } = require('../src/config/database');
      (queryOne as jest.Mock).mockResolvedValueOnce({ id: 'lesson-uuid' });
      (query as jest.Mock).mockResolvedValueOnce([]);

      const res = await request(app)
        .post('/api/progress/test-lesson/quiz')
        .set(authHeader())
        .send({ answers: { q1: 'a', q2: 'b', q3: 'c', q4: 'WRONG', q5: 'WRONG' } });

      expect(res.status).toBe(200);
      expect(res.body.correct).toBe(3);
      expect(res.body.total).toBe(5);

      // score must be Math.round((3/5)*100) = 60 — NOT 3 (raw count), NOT 1600
      expect(res.body.score).toBe(60);
      expect(res.body.score).toBeGreaterThanOrEqual(0);
      expect(res.body.score).toBeLessThanOrEqual(100);
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });

  it('weighted points: 2-pt question earns double (2/3 pts → 67%)', async () => {
    const questions: QuizQuestion[] = [
      { id: 'q1', answer: 'right', points: 2 },
      { id: 'q2', answer: 'right', points: 1 },
    ];
    const tmpDir = await makeTempQuizDir(questions);

    try {
      app = buildApp(tmpDir);
      const { queryOne, query } = require('../src/config/database');
      (queryOne as jest.Mock).mockResolvedValueOnce({ id: 'lesson-uuid' });
      (query as jest.Mock).mockResolvedValueOnce([]);

      // Only q1 answered correctly → 2 pts out of 3 total
      const res = await request(app)
        .post('/api/progress/test-lesson/quiz')
        .set(authHeader())
        .send({ answers: { q1: 'right', q2: 'WRONG' } });

      expect(res.status).toBe(200);
      expect(res.body.correct).toBe(2);   // 2 pts earned
      expect(res.body.total).toBe(3);     // 3 pts possible
      expect(res.body.score).toBe(67);    // Math.round((2/3)*100)
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });
});
