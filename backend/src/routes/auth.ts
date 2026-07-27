import { Router, Request, Response, NextFunction } from 'express';
import axios from 'axios';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { query, queryOne } from '../config/database';
import { redisSet, redisDel } from '../config/redis';
import { generateToken, requireAuth } from '../middleware/auth';
import { createError } from '../middleware/errorHandler';

const router = Router();

// ─── Types ────────────────────────────────────────────────────────────────────
interface GitHubUser {
  id: number;
  login: string;
  name: string | null;
  email: string | null;
  avatar_url: string;
}

interface DbUser {
  id: string;
  email: string | null;
  github_id: string | null;
  github_username: string | null;
  github_avatar: string | null;
  display_name: string | null;
  created_at: string;
}

// ─── GitHub OAuth ─────────────────────────────────────────────────────────────

/**
 * GET /api/auth/github
 * Redirects browser to GitHub OAuth consent screen
 */
router.get('/github', (_req: Request, res: Response) => {
  const { clientId, callbackUrl } = getGitHubOAuthConfig();
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: callbackUrl,
    scope: 'user:email public_repo',
  });
  res.redirect(`https://github.com/login/oauth/authorize?${params}`);
});

/**
 * GET /api/auth/callback
 * GitHub redirects here with `code`. Exchange for access token, upsert user, return JWT.
 */
router.get('/callback', async (req: Request, res: Response, next: NextFunction) => {
  const { code } = req.query;

  if (!code || typeof code !== 'string') {
    return next(createError('Missing OAuth code', 400, 'MISSING_CODE'));
  }

  try {
    const { clientId, clientSecret, callbackUrl } = getGitHubOAuthConfig();

    // 1. Exchange code for access token
    const tokenRes = await axios.post<{ access_token: string; error?: string }>(
      'https://github.com/login/oauth/access_token',
      {
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: callbackUrl,
      },
      { headers: { Accept: 'application/json' } }
    );

    if (tokenRes.data.error) {
      return next(createError('GitHub OAuth failed: ' + tokenRes.data.error, 400, 'OAUTH_ERROR'));
    }

    const accessToken = tokenRes.data.access_token;

    // 2. Fetch GitHub user profile
    const githubUserRes = await axios.get<GitHubUser>('https://api.github.com/user', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const ghUser = githubUserRes.data;

    // 3. Upsert user in database
    const user = await upsertGitHubUser(ghUser);

    // 4. Store GitHub token in Redis (encrypted key, 8h TTL)
    await redisSet(`gh_token:${user.id}`, accessToken, 8 * 60 * 60);

    // 5. Issue JWT
    const jwt = generateToken({
      userId: user.id,
      githubUsername: user.github_username ?? undefined,
    });

    // 6. Redirect frontend with token
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3001';
    res.redirect(`${frontendUrl}/auth/callback?token=${jwt}`);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/auth/register
 * Email + password registration (local dev convenience)
 */
router.post('/register', async (req: Request, res: Response, next: NextFunction) => {
  const { email, password, displayName } = req.body as {
    email?: string;
    password?: string;
    displayName?: string;
  };

  if (!email || !password) {
    return next(createError('email and password are required', 400, 'VALIDATION_ERROR'));
  }

  if (password.length < 8) {
    return next(createError('Password must be at least 8 characters', 400, 'PASSWORD_TOO_SHORT'));
  }

  try {
    const existing = await queryOne<DbUser>('SELECT id FROM users WHERE email = $1', [email]);
    if (existing) {
      return next(createError('Email already registered', 409, 'EMAIL_EXISTS'));
    }

    const hash = await bcrypt.hash(password, 12);
    const id = uuidv4();

    const [user] = await query<DbUser>(
      `INSERT INTO users (id, email, password_hash, display_name, created_at)
       VALUES ($1, $2, $3, $4, NOW())
       RETURNING id, email, github_username, display_name, created_at`,
      [id, email, hash, displayName || email.split('@')[0]]
    );

    const token = generateToken({ userId: user.id });
    res.status(201).json({ success: true, token, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/auth/login
 * Email + password login (local dev convenience)
 */
router.post('/login', async (req: Request, res: Response, next: NextFunction) => {
  const { email, password } = req.body as { email?: string; password?: string };

  if (!email || !password) {
    return next(createError('email and password are required', 400, 'VALIDATION_ERROR'));
  }

  try {
    const user = await queryOne<DbUser & { password_hash: string }>(
      'SELECT id, email, password_hash, github_username, display_name FROM users WHERE email = $1',
      [email]
    );

    if (!user || !user.password_hash) {
      return next(createError('Invalid email or password', 401, 'INVALID_CREDENTIALS'));
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return next(createError('Invalid email or password', 401, 'INVALID_CREDENTIALS'));
    }

    const token = generateToken({ userId: user.id, githubUsername: user.github_username ?? undefined });
    res.json({ success: true, token, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/auth/me
 * Returns current user profile (requires JWT)
 */
router.get('/me', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await queryOne<DbUser>(
      'SELECT id, email, github_id, github_username, github_avatar, display_name, created_at FROM users WHERE id = $1',
      [req.user!.userId]
    );

    if (!user) return next(createError('User not found', 404, 'NOT_FOUND'));

    res.json({ success: true, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/auth/me
 * Update the current user's profile fields.
 */
router.patch('/me', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  const { displayName, githubUsername } = req.body as {
    displayName?: string;
    githubUsername?: string | null;
  };

  try {
    const current = await queryOne<DbUser>(
      'SELECT id FROM users WHERE id = $1',
      [req.user!.userId]
    );

    if (!current) return next(createError('User not found', 404, 'NOT_FOUND'));

    const [updated] = await query<DbUser>(
      `UPDATE users
       SET display_name = COALESCE($1, display_name),
           github_username = COALESCE($2, github_username)
       WHERE id = $3
       RETURNING id, email, github_id, github_username, github_avatar, display_name, created_at`,
      [displayName ?? null, githubUsername ?? null, req.user!.userId]
    );

    res.json({ success: true, user: sanitizeUser(updated) });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/auth/logout
 * Revokes the GitHub token from Redis
 */
router.post('/logout', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    await redisDel(`gh_token:${req.user!.userId}`);
    res.json({ success: true, message: 'Logged out' });
  } catch (err) {
    next(err);
  }
});

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function upsertGitHubUser(ghUser: GitHubUser): Promise<DbUser> {
  const existing = await queryOne<DbUser>(
    'SELECT * FROM users WHERE github_id = $1',
    [String(ghUser.id)]
  );

  if (existing) {
    // Update profile info on each login
    const [updated] = await query<DbUser>(
      `UPDATE users
       SET github_username = $1, github_avatar = $2, display_name = COALESCE(display_name, $3)
       WHERE id = $4
       RETURNING *`,
      [ghUser.login, ghUser.avatar_url, ghUser.name || ghUser.login, existing.id]
    );
    return updated;
  }

  // New user
  const id = uuidv4();
  const [created] = await query<DbUser>(
    `INSERT INTO users (id, email, github_id, github_username, github_avatar, display_name, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, NOW())
     RETURNING *`,
    [id, ghUser.email, String(ghUser.id), ghUser.login, ghUser.avatar_url, ghUser.name || ghUser.login]
  );
  return created;
}

function sanitizeUser(user: Partial<DbUser & { password_hash?: string }>) {
  const { ...safe } = user;
  delete (safe as Record<string, unknown>).password_hash;
  return safe;
}

function getGitHubOAuthConfig() {
  const clientId = process.env.GITHUB_CLIENT_ID;
  const clientSecret = process.env.GITHUB_CLIENT_SECRET;
  const callbackUrl = process.env.GITHUB_CALLBACK_URL;

  const invalidValues = new Set(['', 'your_github_client_id', 'your_github_client_secret']);

  if (!clientId || !clientSecret || !callbackUrl || invalidValues.has(clientId) || invalidValues.has(clientSecret)) {
    throw createError(
      'GitHub OAuth is not configured. Set GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, and GITHUB_CALLBACK_URL.',
      503,
      'OAUTH_NOT_CONFIGURED'
    );
  }

  return { clientId, clientSecret, callbackUrl };
}

export default router;
