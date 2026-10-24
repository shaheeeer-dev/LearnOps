import { frontendUrl as configuredFrontendUrl } from '../config/runtime';
import { randomInt } from 'crypto';
import { Router, Request, Response, NextFunction } from 'express';
import axios from 'axios';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { query, queryOne } from '../config/database';
import { redisSet, redisDel } from '../config/redis';
import { beginOAuth, consumeOAuth, OAuthIntent } from '../services/oauth-state.service';
import { generateToken, requireAuth } from '../middleware/auth';
import { createError } from '../middleware/errorHandler';
import { sendPasswordChangedEmail, sendVerificationCodeEmail, sendRegistrationVerificationEmail } from '../services/email.service';
import { logger } from '../config/logger';
import {
  generateSignedUploadParams,
  deleteCloudinaryImage,
  extractPublicIdFromUrl,
} from '../services/cloudinary.service';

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
  avatar_url: string | null;
  display_name: string | null;
  bio: string | null;
  linkedin_url: string | null;
  website_url: string | null;
  created_at: string;
}

interface NotificationPreferences {
  user_id: string;
  weekly_summary: boolean;
  achievement_emails: boolean;
  new_courses: boolean;
  product_updates: boolean;
  created_at: string;
  updated_at: string;
}

// ─── GitHub OAuth ─────────────────────────────────────────────────────────────

async function githubAuthorizationUrl(res: Response, intent: OAuthIntent): Promise<string> {
  const { clientId, callbackUrl } = getGitHubOAuthConfig();
  const state = await beginOAuth(res, intent);
  const params = new URLSearchParams({
    client_id: clientId, redirect_uri: callbackUrl, scope: 'user:email public_repo', state,
  });
  return `https://github.com/login/oauth/authorize?${params}`;
}

router.get('/github', async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Linking must originate from an authenticated POST, never an attacker-supplied URL.
    if (req.query.action !== undefined || req.query.token !== undefined) {
      throw createError('Start GitHub linking from account settings.', 400, 'INVALID_LINK_REQUEST');
    }
    res.redirect(await githubAuthorizationUrl(res, { action: 'login' }));
  } catch (err) {
    next(err);
  }
});

router.post('/github/link', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId, iat } = req.user!;
    const now = Math.floor(Date.now() / 1000);
    if (typeof userId !== 'string' || !userId || typeof iat !== 'number' ||
        !Number.isFinite(iat) || iat > now || now - iat > 5 * 60) {
      throw createError('Sign in again before linking GitHub.', 401, 'REAUTH_REQUIRED');
    }
    const url = await githubAuthorizationUrl(res, { action: 'link', userId, authenticatedAt: iat });
    res.json({ success: true, url });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/auth/callback
 * GitHub redirects here with `code`. Exchange for access token, upsert user or link account, return JWT.
 */
router.get('/callback', async (req: Request, res: Response, next: NextFunction) => {
  const { code } = req.query;

  if (!code || typeof code !== 'string') {
    return next(createError('Missing OAuth code', 400, 'MISSING_CODE'));
  }

  const frontendUrl = configuredFrontendUrl();

  try {
    const { clientId, clientSecret, callbackUrl } = getGitHubOAuthConfig();

    // Validate browser binding and atomically consume state before any external call.
    const intent = await consumeOAuth(req, res);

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

    // The link target comes exclusively from our single-use server-side record.
    if (intent.action === 'link') {
      const targetUserId = intent.userId;

      const targetUser = await queryOne<DbUser>('SELECT id FROM users WHERE id = $1', [targetUserId]);
      if (!targetUser) throw createError('Account no longer exists', 401, 'UNAUTHORIZED');
      // Check if this GitHub ID is already associated with ANOTHER account
      const existingOwner = await queryOne<{ id: string }>(
        'SELECT id FROM users WHERE github_id = $1 AND id != $2',
        [String(ghUser.id), targetUserId]
      );

      if (existingOwner) {
        return res.redirect(`${frontendUrl}/settings?tab=profile&error=github_already_linked`);
      }

      // Link GitHub account to current user
      const [updatedUser] = await query<DbUser>(
        `UPDATE users
         SET github_id = $1, github_username = $2, github_avatar = $3
         WHERE id = $4
         RETURNING id, email, github_id, github_username, github_avatar, avatar_url, display_name, bio, linkedin_url, website_url, created_at`,
        [String(ghUser.id), ghUser.login, ghUser.avatar_url, targetUserId]
      );

      await redisSet(`gh_token:${updatedUser.id}`, accessToken, 8 * 60 * 60);

      const jwtToken = generateToken({
        userId: updatedUser.id,
        // Linking must not reset the recent-authentication window.
        iat: intent.authenticatedAt,
        githubUsername: updatedUser.github_username ?? undefined,
      });

      return res.redirect(`${frontendUrl}/auth/callback?token=${jwtToken}&status=github_linked`);
    }

    // 4. Default: Upsert user in database (Login / Register via GitHub)
    const user = await upsertGitHubUser(ghUser);

    // Redis encrypts GitHub token values with account-bound AES-GCM (8h TTL)
    await redisSet(`gh_token:${user.id}`, accessToken, 8 * 60 * 60);

    // Issue JWT
    const jwtToken = generateToken({
      userId: user.id,
      githubUsername: user.github_username ?? undefined,
    });

    // Redirect frontend with token
    res.redirect(`${frontendUrl}/auth/callback?token=${jwtToken}`);
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/auth/github
 * Unlink GitHub account from the user profile.
 * Only allowed if user has a password set.
 */
router.delete('/github', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await queryOne<DbUser & { password_hash: string | null }>(
      'SELECT id, password_hash FROM users WHERE id = $1',
      [req.user!.userId]
    );

    if (!user) {
      return next(createError('User not found', 404, 'NOT_FOUND'));
    }

    if (!user.password_hash) {
      return next(
        createError(
          'Cannot disconnect GitHub account because your account was created with GitHub and has no password set.',
          400,
          'OAUTH_PRIMARY_AUTH'
        )
      );
    }

    await query(
      'UPDATE users SET github_id = NULL, github_username = NULL, github_avatar = NULL WHERE id = $1',
      [user.id]
    );

    await redisDel(`gh_token:${user.id}`);

    const updated = await queryOne<DbUser>(
      'SELECT id, email, github_id, github_username, github_avatar, avatar_url, display_name, bio, linkedin_url, website_url, created_at FROM users WHERE id = $1',
      [user.id]
    );

    if (!updated) return next(createError('User not found', 404, 'NOT_FOUND'));

    res.json({ success: true, user: sanitizeUser(updated) });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/auth/register-initiate
 * Step 1 of registration: validate inputs, store pending registration, send OTP.
 * Does NOT create the user yet — avoids cluttering the users table with unverified emails.
 */
router.post('/register-initiate', async (req: Request, res: Response, next: NextFunction) => {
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
    // Reject if email already in use by a verified/active user
    const existing = await queryOne<DbUser>('SELECT id FROM users WHERE email = $1', [email]);
    if (existing) {
      return next(createError('Email already registered', 409, 'EMAIL_EXISTS'));
    }

    const hash = await bcrypt.hash(password, 12);
    const name = displayName?.trim() || email.split('@')[0];

    // Generate 6-digit OTP
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 mins

    // Remove any previous pending registration for this email and insert new
    await query('DELETE FROM pending_registrations WHERE email = $1', [email]);
    await query(
      'INSERT INTO pending_registrations (email, password_hash, display_name, code, expires_at) VALUES ($1, $2, $3, $4, $5)',
      [email, hash, name, code, expiresAt]
    );

    if (!await sendRegistrationVerificationEmail(email, code, name)) {
      return next(createError('Unable to send verification email. Please try again shortly.', 503, 'EMAIL_DELIVERY_FAILED'));
    }

    res.status(200).json({ success: true, message: `Verification code sent to ${email}` });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/auth/register-verify
 * Step 2 of registration: verify OTP, create user, return JWT.
 */
router.post('/register-verify', async (req: Request, res: Response, next: NextFunction) => {
  const { email, code } = req.body as { email?: string; code?: string };

  if (!email || !code) {
    return next(createError('email and code are required', 400, 'VALIDATION_ERROR'));
  }

  try {
    const pending = await queryOne<{
      id: string;
      email: string;
      password_hash: string;
      display_name: string;
      expires_at: Date;
    }>(
      'SELECT id, email, password_hash, display_name, expires_at FROM pending_registrations WHERE email = $1 AND code = $2',
      [email, code.trim()]
    );

    if (!pending) {
      return next(createError('Invalid verification code', 400, 'INVALID_OTP'));
    }

    if (new Date(pending.expires_at) < new Date()) {
      await query('DELETE FROM pending_registrations WHERE id = $1', [pending.id]);
      return next(createError('Verification code has expired. Please register again.', 400, 'OTP_EXPIRED'));
    }

    // Double-check email wasn't registered by someone else while waiting
    const conflict = await queryOne<DbUser>('SELECT id FROM users WHERE email = $1', [email]);
    if (conflict) {
      await query('DELETE FROM pending_registrations WHERE id = $1', [pending.id]);
      return next(createError('Email already registered', 409, 'EMAIL_EXISTS'));
    }

    // Create the verified user
    const id = uuidv4();
    const [user] = await query<DbUser>(
      `INSERT INTO users (id, email, password_hash, display_name, email_verified, created_at)
       VALUES ($1, $2, $3, $4, TRUE, NOW())
       RETURNING id, email, github_id, github_username, github_avatar, avatar_url, display_name, bio, linkedin_url, website_url, created_at`,
      [id, pending.email, pending.password_hash, pending.display_name]
    );

    // Clean up pending record
    await query('DELETE FROM pending_registrations WHERE id = $1', [pending.id]);

    await ensureNotificationPreferences(user.id);

    const token = generateToken({ userId: user.id });
    res.status(201).json({ success: true, token, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/auth/register
 * @deprecated Use /register-initiate + /register-verify instead.
 * Kept for backward compatibility — immediately creates user (email_verified = true).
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
      `INSERT INTO users (id, email, password_hash, display_name, email_verified, created_at)
       VALUES ($1, $2, $3, $4, TRUE, NOW())
       RETURNING id, email, github_id, github_username, github_avatar, avatar_url, display_name, bio, linkedin_url, website_url, created_at`,
      [id, email, hash, displayName || email.split('@')[0]]
    );

    await ensureNotificationPreferences(user.id);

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
      'SELECT id, email, password_hash, github_id, github_username, github_avatar, avatar_url, display_name, bio, linkedin_url, website_url, created_at FROM users WHERE email = $1',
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
 * GET /api/auth/check-availability
 * Checks if email or github_username is already registered by another user.
 */
router.get('/check-availability', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  const { email, githubUsername } = req.query as { email?: string; githubUsername?: string };

  try {
    let emailTaken = false;
    let githubTaken = false;

    if (email && typeof email === 'string' && email.trim().length > 0) {
      const existingEmail = await queryOne<{ id: string }>(
        'SELECT id FROM users WHERE LOWER(email) = LOWER($1) AND id != $2',
        [email.trim(), req.user!.userId]
      );
      if (existingEmail) emailTaken = true;
    }

    if (githubUsername && typeof githubUsername === 'string' && githubUsername.trim().length > 0) {
      const existingGithub = await queryOne<{ id: string }>(
        'SELECT id FROM users WHERE LOWER(github_username) = LOWER($1) AND id != $2',
        [githubUsername.trim(), req.user!.userId]
      );
      if (existingGithub) githubTaken = true;
    }

    res.json({ success: true, emailTaken, githubTaken });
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
      'SELECT id, email, github_id, github_username, github_avatar, avatar_url, display_name, bio, linkedin_url, website_url, created_at FROM users WHERE id = $1',
      [req.user!.userId]
    );

    if (!user) return next(createError('User not found', 404, 'NOT_FOUND'));

    res.json({ success: true, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/auth/me/avatar
 * Generate signed Cloudinary upload parameters.
 * The browser uploads the image directly to Cloudinary using these params.
 */
router.post('/me/avatar', requireAuth, (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
      return next(createError('Cloudinary is not configured on this server.', 503, 'CLOUDINARY_NOT_CONFIGURED'));
    }
    const params = generateSignedUploadParams(req.user!.userId);
    res.json({ success: true, ...params });
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/auth/me/avatar
 * Save the Cloudinary URL returned after a successful direct upload.
 */
router.patch('/me/avatar', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  const { avatarUrl } = req.body as { avatarUrl?: string };

  if (!avatarUrl || typeof avatarUrl !== 'string') {
    return next(createError('avatarUrl is required', 400, 'VALIDATION_ERROR'));
  }

  // Validate that the URL is from Cloudinary
  if (!avatarUrl.includes('res.cloudinary.com')) {
    return next(createError('Invalid avatar URL: must be a Cloudinary URL', 400, 'INVALID_URL'));
  }

  try {
    // Fetch current avatar to delete old one from Cloudinary
    const current = await queryOne<{ avatar_url: string | null }>(
      'SELECT avatar_url FROM users WHERE id = $1',
      [req.user!.userId]
    );

    if (current?.avatar_url && current.avatar_url !== avatarUrl) {
      const oldPublicId = extractPublicIdFromUrl(current.avatar_url);
      if (oldPublicId) {
        deleteCloudinaryImage(oldPublicId).catch(() => {});
      }
    }

    await query('UPDATE users SET avatar_url = $1 WHERE id = $2', [avatarUrl, req.user!.userId]);

    const updated = await queryOne<DbUser>(
      'SELECT id, email, github_id, github_username, github_avatar, avatar_url, display_name, bio, linkedin_url, website_url, created_at FROM users WHERE id = $1',
      [req.user!.userId]
    );

    if (!updated) return next(createError('User not found', 404, 'NOT_FOUND'));

    res.json({ success: true, user: sanitizeUser(updated) });
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/auth/me/avatar
 * Remove the user's custom avatar (clears DB and deletes from Cloudinary).
 */
router.delete('/me/avatar', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const current = await queryOne<{ avatar_url: string | null }>(
      'SELECT avatar_url FROM users WHERE id = $1',
      [req.user!.userId]
    );

    if (current?.avatar_url) {
      const publicId = extractPublicIdFromUrl(current.avatar_url);
      if (publicId) {
        deleteCloudinaryImage(publicId).catch(() => {});
      }
    }

    await query('UPDATE users SET avatar_url = NULL WHERE id = $1', [req.user!.userId]);

    const updated = await queryOne<DbUser>(
      'SELECT id, email, github_id, github_username, github_avatar, avatar_url, display_name, bio, linkedin_url, website_url, created_at FROM users WHERE id = $1',
      [req.user!.userId]
    );

    if (!updated) return next(createError('User not found', 404, 'NOT_FOUND'));

    res.json({ success: true, user: sanitizeUser(updated) });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/auth/send-verification-code
 * Send a 6-digit OTP code to user's registered email for sensitive updates.
 */
router.post('/send-verification-code', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await queryOne<DbUser>('SELECT id, email, display_name FROM users WHERE id = $1', [req.user!.userId]);

    if (!user) return next(createError('User not found', 404, 'NOT_FOUND'));
    const requestedEmail = req.body?.email;
    if (requestedEmail !== undefined && typeof requestedEmail !== 'string') {
      return next(createError('Enter a valid email address', 400, 'VALIDATION_ERROR'));
    }
    const targetEmail = typeof requestedEmail === 'string' ? requestedEmail.trim().toLowerCase() : undefined;
    const destination = user.email || targetEmail;
    if (!destination || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(destination) || destination.length > 254) {
      return next(createError('Enter a valid email address', 400, 'VALIDATION_ERROR'));
    }
    if (user.email && targetEmail && targetEmail !== user.email.toLowerCase()) {
      return next(createError('The account email cannot be changed here', 409, 'EMAIL_LOCKED'));
    }
    const addingEmail = !user.email;
    if (addingEmail && await queryOne('SELECT id FROM users WHERE lower(email) = $1 AND id != $2', [destination, user.id])) {
      return next(createError('Email already registered by another account', 409, 'EMAIL_EXISTS'));
    }
    const code = randomInt(100000, 1000000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    const id = uuidv4();
    await query('DELETE FROM verification_codes WHERE user_id = $1', [user.id]);
    await query(
      'INSERT INTO verification_codes (id, user_id, code, type, expires_at, target_email) VALUES ($1, $2, $3, $4, $5, $6)',
      [id, user.id, code, addingEmail ? 'email_add' : 'profile_update', expiresAt, addingEmail ? destination : null]
    );
    if (!await sendVerificationCodeEmail(destination, code, user.display_name || undefined)) {
      await query('DELETE FROM verification_codes WHERE id = $1', [id]);
      return next(createError('Unable to send verification email. Please try again shortly.', 503, 'EMAIL_DELIVERY_FAILED'));
    }
    res.json({ success: true, message: `Verification code sent to ${destination}` });
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/auth/me
 * Update the current user's profile fields.
 * Verify existing-account updates or ownership of a newly added email before saving.
 */
router.patch('/me', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  const { displayName, email, githubUsername, bio, linkedinUrl, websiteUrl, verificationCode } = req.body as {
    displayName?: string;
    email?: string | null;
    githubUsername?: string | null;
    bio?: string | null;
    linkedinUrl?: string | null;
    websiteUrl?: string | null;
    verificationCode?: string;
  };

  try {
    const current = await queryOne<DbUser>('SELECT id, email, github_id FROM users WHERE id = $1', [req.user!.userId]);

    if (!current) return next(createError('User not found', 404, 'NOT_FOUND'));

    if (email !== undefined && email !== null && typeof email !== 'string') {
      return next(createError('Enter a valid email address', 400, 'VALIDATION_ERROR'));
    }
    const targetEmail = typeof email === 'string' ? email.trim().toLowerCase() : null;
    if (current.email && email !== undefined && targetEmail !== current.email.toLowerCase()) {
      return next(createError('The account email cannot be changed here', 409, 'EMAIL_LOCKED'));
    }
    const addingEmail = !current.email && Boolean(targetEmail);
    if (addingEmail) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail!) || targetEmail!.length > 254) {
        return next(createError('Enter a valid email address', 400, 'VALIDATION_ERROR'));
      }
      if (await queryOne('SELECT id FROM users WHERE lower(email) = $1 AND id != $2', [targetEmail, current.id])) {
        return next(createError('Email already registered by another account', 409, 'EMAIL_EXISTS'));
      }
    }
    if (current.email || addingEmail) {
      if (typeof verificationCode !== 'string' || !/^\d{6}$/.test(verificationCode.trim())) {
        return next(createError('Security verification code is required to save changes', 422, 'OTP_REQUIRED'));
      }
      // Atomically consume one unexpired code scoped to its purpose and address.
      const validCode = await queryOne<{ id: string }>(
        `DELETE FROM verification_codes WHERE user_id = $1 AND code = $2
         AND type = $3 AND target_email IS NOT DISTINCT FROM $4
         AND expires_at > NOW() RETURNING id`,
        [current.id, verificationCode.trim(), addingEmail ? 'email_add' : 'profile_update', addingEmail ? targetEmail : null]
      );
      if (!validCode) return next(createError('Invalid or expired verification code', 400, 'INVALID_OTP'));
    }

    const fields: string[] = [];
    const values: Array<string | null> = [];

    const addField = (column: string, value: string | null | undefined) => {
      if (value === undefined) return;
      values.push(value);
      fields.push(`${column} = $${values.length}`);
    };

    addField('display_name', displayName ?? null);

    if (addingEmail) {
      addField('email', targetEmail);
      fields.push('email_verified = TRUE');
    }

    addField('bio', bio ?? null);
    addField('linkedin_url', linkedinUrl ?? null);
    addField('website_url', websiteUrl ?? null);

    if (fields.length > 0) {
      values.push(req.user!.userId);
      const userParameter = values.length;
      values.push(current.email);
      const saved = await query<DbUser>(
        `UPDATE users SET ${fields.join(', ')} WHERE id = $${userParameter}
         AND email IS NOT DISTINCT FROM $${values.length} RETURNING id`,
        values
      );
      if (!saved.length) return next(createError('Account changed. Refresh and try again.', 409, 'PROFILE_CHANGED'));
    }

    const updated = await queryOne<DbUser>(
      'SELECT id, email, github_id, github_username, github_avatar, avatar_url, display_name, bio, linkedin_url, website_url, created_at FROM users WHERE id = $1',
      [req.user!.userId]
    );

    if (!updated) return next(createError('User not found', 404, 'NOT_FOUND'));

    res.json({ success: true, user: sanitizeUser(updated) });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/auth/change-password
 * Change password for email/password authenticated users (requires OTP verification).
 */
router.post('/change-password', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  const { currentPassword, newPassword, verificationCode } = req.body as {
    currentPassword?: string;
    newPassword?: string;
    verificationCode?: string;
  };

  if (!currentPassword || !newPassword) {
    return next(createError('Current password and new password are required', 400, 'VALIDATION_ERROR'));
  }

  if (newPassword.length < 8) {
    return next(createError('New password must be at least 8 characters long', 400, 'PASSWORD_TOO_SHORT'));
  }

  try {
    const user = await queryOne<DbUser & { password_hash: string | null }>(
      'SELECT id, email, display_name, password_hash, github_id FROM users WHERE id = $1',
      [req.user!.userId]
    );

    if (!user) {
      return next(createError('User not found', 404, 'NOT_FOUND'));
    }

    if (!user.password_hash) {
      return next(
        createError(
          'Password management is disabled for GitHub OAuth accounts.',
          400,
          'OAUTH_ACCOUNT_NO_PASSWORD'
        )
      );
    }

    if (user.email) {
      if (!verificationCode) {
        return next(createError('Security verification code is required to change password', 422, 'OTP_REQUIRED'));
      }

      const validCode = await queryOne<{ id: string }>(
        "SELECT id FROM verification_codes WHERE user_id = $1 AND code = $2 AND type = 'profile_update' AND target_email IS NULL AND expires_at > NOW()",
        [user.id, verificationCode.trim()]
      );

      if (!validCode) {
        return next(createError('Invalid or expired verification code', 400, 'INVALID_OTP'));
      }

      await query('DELETE FROM verification_codes WHERE id = $1', [validCode.id]);
    }

    const valid = await bcrypt.compare(currentPassword, user.password_hash);
    if (!valid) {
      return next(createError('Current password is incorrect', 400, 'INVALID_PASSWORD'));
    }

    const newHash = await bcrypt.hash(newPassword, 12);
    await query('UPDATE users SET password_hash = $1 WHERE id = $2', [newHash, user.id]);

    if (user.email) {
      // Fire-and-forget security notification email
      sendPasswordChangedEmail(user.email, user.display_name || undefined).catch((err) => {
        logger.error({ err }, 'Failed to send password changed email');
      });
    }

    res.json({ success: true, message: 'Password updated successfully' });
  } catch (err) {
    next(err);
  }
});


/**
 * GET /api/auth/preferences
 * Returns the current user's notification preferences.
 */
router.get('/preferences', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const preferences = await ensureNotificationPreferences(req.user!.userId);
    res.json({ success: true, preferences });
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/auth/preferences
 * Update the current user's notification preferences.
 */
router.patch('/preferences', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  const body = req.body as {
    weeklySummary?: boolean;
    achievementEmails?: boolean;
    newCourses?: boolean;
    productUpdates?: boolean;
    weekly_summary?: boolean;
    achievement_emails?: boolean;
    new_courses?: boolean;
    product_updates?: boolean;
  };

  const weeklySummary = body.weeklySummary ?? body.weekly_summary;
  const achievementEmails = body.achievementEmails ?? body.achievement_emails;
  const newCourses = body.newCourses ?? body.new_courses;
  const productUpdates = body.productUpdates ?? body.product_updates;

  try {
    await ensureNotificationPreferences(req.user!.userId);

    const [updated] = await query<NotificationPreferences>(
      `UPDATE notification_preferences
       SET weekly_summary = COALESCE($1, weekly_summary),
           achievement_emails = COALESCE($2, achievement_emails),
           new_courses = COALESCE($3, new_courses),
           product_updates = COALESCE($4, product_updates)
       WHERE user_id = $5
       RETURNING *`,
      [weeklySummary ?? null, achievementEmails ?? null, newCourses ?? null, productUpdates ?? null, req.user!.userId]
    );

    res.json({ success: true, preferences: updated });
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
    'SELECT id, email, github_id, github_username, github_avatar, avatar_url, display_name, bio, linkedin_url, website_url, created_at FROM users WHERE github_id = $1',
    [String(ghUser.id)]
  );

  if (existing) {
    // Update profile info on each login
    const [updated] = await query<DbUser>(
      `UPDATE users
       SET github_username = $1, github_avatar = $2, display_name = COALESCE(display_name, $3)
       WHERE id = $4
       RETURNING id, email, github_id, github_username, github_avatar, avatar_url, display_name, bio, linkedin_url, website_url, created_at`,
      [ghUser.login, ghUser.avatar_url, ghUser.name || ghUser.login, existing.id]
    );

    await ensureNotificationPreferences(updated.id);
    return updated;
  }

  // New user
  const id = uuidv4();
  const [created] = await query<DbUser>(
    `INSERT INTO users (id, email, github_id, github_username, github_avatar, display_name, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, NOW())
     RETURNING id, email, github_id, github_username, github_avatar, avatar_url, display_name, bio, linkedin_url, website_url, created_at`,
    [id, ghUser.email, String(ghUser.id), ghUser.login, ghUser.avatar_url, ghUser.name || ghUser.login]
  );

  await ensureNotificationPreferences(created.id);
  return created;
}

function sanitizeUser(user: Partial<DbUser & { password_hash?: string }>) {
  const { ...safe } = user;
  delete (safe as Record<string, unknown>).password_hash;
  return safe;
}

async function ensureNotificationPreferences(userId: string) {
  await query(
    `INSERT INTO notification_preferences (user_id)
     VALUES ($1)
     ON CONFLICT (user_id) DO NOTHING`,
    [userId]
  );

  return queryOne<NotificationPreferences>(
    'SELECT * FROM notification_preferences WHERE user_id = $1',
    [userId]
  );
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
