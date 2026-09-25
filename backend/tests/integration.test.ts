import request from 'supertest';
import express from 'express';

// ─── Mock logger to prevent pino-pretty import issues in test env ─────────────
jest.mock('../src/config/logger', () => ({
  logger: {
    info: jest.fn(),
    error: jest.fn(),
    warn: jest.fn(),
    debug: jest.fn(),
  },
}));

// ─── Mock heavy dependencies so tests run without Docker/DB/Redis ─────────────

jest.mock('../src/config/database', () => ({
  pool: {
    query: jest.fn().mockResolvedValue({ rows: [] }),
  },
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
  validationService: {
    validate: jest.fn().mockResolvedValue({
      passed: true,
      score: 100,
      output: 'TASK:T1:Test task:PASS:OK\nLAB_STATUS:COMPLETE',
      tasks: [{ id: 'T1', description: 'Test task', passed: true, message: 'OK' }],
    }),
  },
}));

jest.mock('../src/services/github.service', () => ({
  githubService: {
    pushProgressCommit: jest.fn().mockResolvedValue(null),
  },
}));

jest.mock('../src/services/email.service', () => ({
  sendRegistrationVerificationEmail: jest.fn(),
  sendVerificationCodeEmail: jest.fn(),
  sendPasswordChangedEmail: jest.fn().mockResolvedValue(true),
}));

// ─── Helpers ──────────────────────────────────────────────────────────────────

import jwt from 'jsonwebtoken';

const JWT_SECRET = 'test_secret_minimum_32_characters_long_for_tests';
process.env.JWT_SECRET = JWT_SECRET;
process.env.NODE_ENV = 'test';

function makeToken(userId = 'user-uuid-1234') {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '1h' });
}

function authHeader(userId = 'user-uuid-1234') {
  return { Authorization: `Bearer ${makeToken(userId)}` };
}

// ─── Auth route tests ─────────────────────────────────────────────────────────

describe('Auth routes', () => {
  let app: express.Express;

  beforeEach(() => {
    jest.clearAllMocks();
    app = express();
    app.use(express.json());
    const { default: authRouter } = require('../src/routes/auth');
    app.use('/api/auth', authRouter);
    const { errorHandler } = require('../src/middleware/errorHandler');
    app.use(errorHandler);
  });

  describe('verification email delivery', () => {
    it.each([true, false])('registration reports provider success=%s accurately', async delivered => {
      const { queryOne } = require('../src/config/database');
      const { sendRegistrationVerificationEmail } = require('../src/services/email.service');
      queryOne.mockResolvedValue(null);
      sendRegistrationVerificationEmail.mockResolvedValue(delivered);
      const res = await request(app).post('/api/auth/register-initiate')
        .send({ email: 'learner@example.com', password: 'password123' });
      expect(res.status).toBe(delivered ? 200 : 503);
      expect(res.body.success).toBe(delivered);
      if (!delivered) expect(res.body.code).toBe('EMAIL_DELIVERY_FAILED');
    });
    it.each([true, false])('profile verification reports provider success=%s accurately', async delivered => {
      const { queryOne } = require('../src/config/database');
      const { sendVerificationCodeEmail } = require('../src/services/email.service');
      queryOne.mockResolvedValue({ id: 'user-uuid-1234', email: 'learner@example.com' });
      sendVerificationCodeEmail.mockResolvedValue(delivered);
      const res = await request(app).post('/api/auth/send-verification-code').set(authHeader());
      expect(res.status).toBe(delivered ? 200 : 503);
      expect(res.body.success).toBe(delivered);
      if (!delivered) expect(res.body.code).toBe('EMAIL_DELIVERY_FAILED');
    });
  });

  describe('POST /api/auth/register', () => {
    it('returns 400 when email is missing', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ password: 'password123' });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('returns 400 when password is too short', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ email: 'test@example.com', password: 'short' });
      expect(res.status).toBe(400);
      expect(res.body.code).toBe('PASSWORD_TOO_SHORT');
    });

    it('creates a new user and returns token when valid', async () => {
      const { queryOne, query } = require('../src/config/database');
      // auth.ts calls queryOne first to check if email exists, then query to INSERT
      (queryOne as jest.Mock).mockResolvedValueOnce(null); // no existing user
      (query as jest.Mock).mockResolvedValueOnce([
        { id: 'new-uuid', email: 'newuser@test.com', github_username: null, display_name: 'newuser' },
      ]);

      const res = await request(app)
        .post('/api/auth/register')
        .send({ email: 'newuser@test.com', password: 'password123' });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.token).toBeDefined();
    });
  });

  describe('POST /api/auth/login', () => {
    it('returns 400 when credentials are missing', async () => {
      const res = await request(app).post('/api/auth/login').send({});
      expect(res.status).toBe(400);
    });

    it('returns 401 when user does not exist', async () => {
      const { queryOne } = require('../src/config/database');
      (queryOne as jest.Mock).mockResolvedValueOnce(null);

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'nobody@example.com', password: 'password123' });
      expect(res.status).toBe(401);
      expect(res.body.code).toBe('INVALID_CREDENTIALS');
    });
  });

  describe('GET /api/auth/me', () => {
    it('returns 401 when no token provided', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.status).toBe(401);
    });

    it('returns user data with valid token', async () => {
      const { queryOne } = require('../src/config/database');
      (queryOne as jest.Mock).mockResolvedValueOnce({
        id: 'user-uuid-1234',
        email: 'test@example.com',
        github_id: null,
        github_username: null,
        github_avatar: null,
        display_name: 'testuser',
        created_at: new Date().toISOString(),
      });

      const res = await request(app)
        .get('/api/auth/me')
        .set(authHeader());
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.user.email).toBe('test@example.com');
    });

    it('returns 404 when token is valid but user not found', async () => {
      const { queryOne } = require('../src/config/database');
      (queryOne as jest.Mock).mockResolvedValueOnce(null);

      const res = await request(app)
        .get('/api/auth/me')
        .set(authHeader());
      expect(res.status).toBe(404);
    });
  });
});

// ─── Lessons route tests ───────────────────────────────────────────────────────

describe('Lessons routes', () => {
  let app: express.Express;

  beforeEach(() => {
    jest.clearAllMocks();
    app = express();
    app.use(express.json());
    const { default: lessonsRouter } = require('../src/routes/lessons');
    app.use('/api/lessons', lessonsRouter);
    const { errorHandler } = require('../src/middleware/errorHandler');
    app.use(errorHandler);
  });

  describe('GET /api/lessons', () => {
    it('returns list of lessons', async () => {
      const { query } = require('../src/config/database');
      (query as jest.Mock)
        .mockResolvedValueOnce([
          { id: '111', slug: 'lesson-1-linux-basics', title: 'Linux Basics', topic: 'Linux', difficulty: 'Beginner', estimated_time_minutes: 90 },
        ])
        .mockResolvedValue([]); // prerequisites for each lesson

      const res = await request(app).get('/api/lessons');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.lessons)).toBe(true);
    });
  });

  describe('GET /api/lessons/courses', () => {
    it('groups nested lesson folders into course summaries', async () => {
      const { query } = require('../src/config/database');
      (query as jest.Mock)
        .mockResolvedValueOnce([
          {
            id: '111',
            slug: 'lesson-1-linux-basics',
            title: 'Linux Basics',
            topic: 'Linux Fundamentals',
            difficulty: 'Beginner',
            estimated_time_minutes: 90,
          },
          {
            id: '222',
            slug: 'lesson-4-linux-permissions',
            title: 'Linux Permissions',
            topic: 'Linux Fundamentals',
            difficulty: 'Beginner',
            estimated_time_minutes: 75,
          },
          {
            id: '333',
            slug: 'lesson-6-users-groups',
            title: 'Users & Groups',
            topic: 'Linux Fundamentals',
            difficulty: 'Beginner',
            estimated_time_minutes: 80,
          },
        ])
        // Single batched prereq query: lesson-1 has none, lesson-2 requires lesson-1, lesson-3 requires lesson-2
        .mockResolvedValueOnce([
          { lesson_id: '222', prerequisite_slug: 'lesson-1-linux-basics' },
          { lesson_id: '333', prerequisite_slug: 'lesson-4-linux-permissions' },
        ]);

      const res = await request(app).get('/api/lessons/courses');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const courseTitles = res.body.courses.map((course: { title: string }) => course.title);
      expect(courseTitles).toContain('Linux Fundamentals');

      const linuxCourse = res.body.courses.find((course: { title: string }) => course.title === 'Linux Fundamentals');
      expect(linuxCourse.lessonCount).toBe(3);
      expect(linuxCourse.completionPercentage).toBe(0);
      expect(linuxCourse.nextLesson.slug).toBe('lesson-1-linux-basics');
    });
  });

  describe('GET /api/lessons/:slug/check-prerequisites', () => {
    it('reports missing prerequisites for guests', async () => {
      const { queryOne, query } = require('../src/config/database');
      (queryOne as jest.Mock).mockResolvedValueOnce({ id: 'lesson-222' });
      (query as jest.Mock).mockResolvedValueOnce([{ prerequisite_id: 'lesson-111', prerequisite_slug: 'lesson-1-linux-basics' }]);

      const res = await request(app).get('/api/lessons/lesson-4-linux-permissions/check-prerequisites');
      expect(res.status).toBe(200);
      expect(res.body.canAccess).toBe(false);
      expect(res.body.missingPrerequisites).toEqual(['lesson-1-linux-basics']);
    });

    it('returns canAccess=true when no prerequisites exist', async () => {
      const { queryOne, query } = require('../src/config/database');
      (queryOne as jest.Mock).mockResolvedValueOnce({ id: 'lesson-111' });
      (query as jest.Mock).mockResolvedValueOnce([]); // no prerequisites

      const res = await request(app)
        .get('/api/lessons/lesson-1-linux-basics/check-prerequisites')
        .set(authHeader());
      expect(res.status).toBe(200);
      expect(res.body.canAccess).toBe(true);
      expect(res.body.missingPrerequisites).toHaveLength(0);
    });

    it('returns canAccess=false when prerequisites not completed', async () => {
      const { queryOne, query } = require('../src/config/database');
      (queryOne as jest.Mock).mockResolvedValueOnce({ id: 'lesson-222' });
      (query as jest.Mock)
        .mockResolvedValueOnce([{ prerequisite_id: 'lesson-111', prerequisite_slug: 'lesson-1-linux-basics' }]) // prereqs exist
        .mockResolvedValueOnce([]); // none completed

      const res = await request(app)
        .get('/api/lessons/lesson-4-linux-permissions/check-prerequisites')
        .set(authHeader());
      expect(res.status).toBe(200);
      expect(res.body.canAccess).toBe(false);
      expect(res.body.missingPrerequisites).toContain('lesson-1-linux-basics');
    });
  });
});

// ─── Progress route tests ──────────────────────────────────────────────────────

describe('Progress routes', () => {
  let app: express.Express;

  beforeEach(() => {
    jest.clearAllMocks();
    app = express();
    app.use(express.json());
    const { default: progressRouter } = require('../src/routes/progress');
    app.use('/api/progress', progressRouter);
    const { errorHandler } = require('../src/middleware/errorHandler');
    app.use(errorHandler);
  });

  describe('GET /api/progress', () => {
    it('returns 401 without token', async () => {
      const res = await request(app).get('/api/progress');
      expect(res.status).toBe(401);
    });

    it('returns progress summary for authenticated user', async () => {
      const { query, queryOne } = require('../src/config/database');
      (query as jest.Mock).mockResolvedValueOnce([]); // no progress yet
      (queryOne as jest.Mock).mockResolvedValueOnce({ count: '3' }); // 3 total lessons

      const res = await request(app)
        .get('/api/progress')
        .set(authHeader());
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.summary).toBeDefined();
      expect(res.body.summary.totalLessons).toBe(3);
      expect(res.body.summary.completed).toBe(0);
    });
  });
});
