"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const axios_1 = __importDefault(require("axios"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const uuid_1 = require("uuid");
const database_1 = require("../config/database");
const redis_1 = require("../config/redis");
const auth_1 = require("../middleware/auth");
const errorHandler_1 = require("../middleware/errorHandler");
const router = (0, express_1.Router)();
// ─── GitHub OAuth ─────────────────────────────────────────────────────────────
/**
 * GET /api/auth/github
 * Redirects browser to GitHub OAuth consent screen
 */
router.get('/github', (_req, res) => {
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
router.get('/callback', async (req, res, next) => {
    const { code } = req.query;
    if (!code || typeof code !== 'string') {
        return next((0, errorHandler_1.createError)('Missing OAuth code', 400, 'MISSING_CODE'));
    }
    try {
        const { clientId, clientSecret, callbackUrl } = getGitHubOAuthConfig();
        // 1. Exchange code for access token
        const tokenRes = await axios_1.default.post('https://github.com/login/oauth/access_token', {
            client_id: clientId,
            client_secret: clientSecret,
            code,
            redirect_uri: callbackUrl,
        }, { headers: { Accept: 'application/json' } });
        if (tokenRes.data.error) {
            return next((0, errorHandler_1.createError)('GitHub OAuth failed: ' + tokenRes.data.error, 400, 'OAUTH_ERROR'));
        }
        const accessToken = tokenRes.data.access_token;
        // 2. Fetch GitHub user profile
        const githubUserRes = await axios_1.default.get('https://api.github.com/user', {
            headers: { Authorization: `Bearer ${accessToken}` },
        });
        const ghUser = githubUserRes.data;
        // 3. Upsert user in database
        const user = await upsertGitHubUser(ghUser);
        // 4. Store GitHub token in Redis (encrypted key, 8h TTL)
        await (0, redis_1.redisSet)(`gh_token:${user.id}`, accessToken, 8 * 60 * 60);
        // 5. Issue JWT
        const jwt = (0, auth_1.generateToken)({
            userId: user.id,
            githubUsername: user.github_username ?? undefined,
        });
        // 6. Redirect frontend with token
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3001';
        res.redirect(`${frontendUrl}/auth/callback?token=${jwt}`);
    }
    catch (err) {
        next(err);
    }
});
/**
 * POST /api/auth/register
 * Email + password registration (local dev convenience)
 */
router.post('/register', async (req, res, next) => {
    const { email, password, displayName } = req.body;
    if (!email || !password) {
        return next((0, errorHandler_1.createError)('email and password are required', 400, 'VALIDATION_ERROR'));
    }
    if (password.length < 8) {
        return next((0, errorHandler_1.createError)('Password must be at least 8 characters', 400, 'PASSWORD_TOO_SHORT'));
    }
    try {
        const existing = await (0, database_1.queryOne)('SELECT id FROM users WHERE email = $1', [email]);
        if (existing) {
            return next((0, errorHandler_1.createError)('Email already registered', 409, 'EMAIL_EXISTS'));
        }
        const hash = await bcryptjs_1.default.hash(password, 12);
        const id = (0, uuid_1.v4)();
        const [user] = await (0, database_1.query)(`INSERT INTO users (id, email, password_hash, display_name, created_at)
       VALUES ($1, $2, $3, $4, NOW())
       RETURNING id, email, github_username, display_name, created_at`, [id, email, hash, displayName || email.split('@')[0]]);
        const token = (0, auth_1.generateToken)({ userId: user.id });
        res.status(201).json({ success: true, token, user: sanitizeUser(user) });
    }
    catch (err) {
        next(err);
    }
});
/**
 * POST /api/auth/login
 * Email + password login (local dev convenience)
 */
router.post('/login', async (req, res, next) => {
    const { email, password } = req.body;
    if (!email || !password) {
        return next((0, errorHandler_1.createError)('email and password are required', 400, 'VALIDATION_ERROR'));
    }
    try {
        const user = await (0, database_1.queryOne)('SELECT id, email, password_hash, github_username, display_name FROM users WHERE email = $1', [email]);
        if (!user || !user.password_hash) {
            return next((0, errorHandler_1.createError)('Invalid email or password', 401, 'INVALID_CREDENTIALS'));
        }
        const valid = await bcryptjs_1.default.compare(password, user.password_hash);
        if (!valid) {
            return next((0, errorHandler_1.createError)('Invalid email or password', 401, 'INVALID_CREDENTIALS'));
        }
        const token = (0, auth_1.generateToken)({ userId: user.id, githubUsername: user.github_username ?? undefined });
        res.json({ success: true, token, user: sanitizeUser(user) });
    }
    catch (err) {
        next(err);
    }
});
/**
 * GET /api/auth/me
 * Returns current user profile (requires JWT)
 */
router.get('/me', auth_1.requireAuth, async (req, res, next) => {
    try {
        const user = await (0, database_1.queryOne)('SELECT id, email, github_id, github_username, github_avatar, display_name, created_at FROM users WHERE id = $1', [req.user.userId]);
        if (!user)
            return next((0, errorHandler_1.createError)('User not found', 404, 'NOT_FOUND'));
        res.json({ success: true, user: sanitizeUser(user) });
    }
    catch (err) {
        next(err);
    }
});
/**
 * PATCH /api/auth/me
 * Update the current user's profile fields.
 */
router.patch('/me', auth_1.requireAuth, async (req, res, next) => {
    const { displayName, githubUsername } = req.body;
    try {
        const current = await (0, database_1.queryOne)('SELECT id FROM users WHERE id = $1', [req.user.userId]);
        if (!current)
            return next((0, errorHandler_1.createError)('User not found', 404, 'NOT_FOUND'));
        const [updated] = await (0, database_1.query)(`UPDATE users
       SET display_name = COALESCE($1, display_name),
           github_username = COALESCE($2, github_username)
       WHERE id = $3
       RETURNING id, email, github_id, github_username, github_avatar, display_name, created_at`, [displayName ?? null, githubUsername ?? null, req.user.userId]);
        res.json({ success: true, user: sanitizeUser(updated) });
    }
    catch (err) {
        next(err);
    }
});
/**
 * POST /api/auth/logout
 * Revokes the GitHub token from Redis
 */
router.post('/logout', auth_1.requireAuth, async (req, res, next) => {
    try {
        await (0, redis_1.redisDel)(`gh_token:${req.user.userId}`);
        res.json({ success: true, message: 'Logged out' });
    }
    catch (err) {
        next(err);
    }
});
// ─── Helpers ──────────────────────────────────────────────────────────────────
async function upsertGitHubUser(ghUser) {
    const existing = await (0, database_1.queryOne)('SELECT * FROM users WHERE github_id = $1', [String(ghUser.id)]);
    if (existing) {
        // Update profile info on each login
        const [updated] = await (0, database_1.query)(`UPDATE users
       SET github_username = $1, github_avatar = $2, display_name = COALESCE(display_name, $3)
       WHERE id = $4
       RETURNING *`, [ghUser.login, ghUser.avatar_url, ghUser.name || ghUser.login, existing.id]);
        return updated;
    }
    // New user
    const id = (0, uuid_1.v4)();
    const [created] = await (0, database_1.query)(`INSERT INTO users (id, email, github_id, github_username, github_avatar, display_name, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, NOW())
     RETURNING *`, [id, ghUser.email, String(ghUser.id), ghUser.login, ghUser.avatar_url, ghUser.name || ghUser.login]);
    return created;
}
function sanitizeUser(user) {
    const { ...safe } = user;
    delete safe.password_hash;
    return safe;
}
function getGitHubOAuthConfig() {
    const clientId = process.env.GITHUB_CLIENT_ID;
    const clientSecret = process.env.GITHUB_CLIENT_SECRET;
    const callbackUrl = process.env.GITHUB_CALLBACK_URL;
    const invalidValues = new Set(['', 'your_github_client_id', 'your_github_client_secret']);
    if (!clientId || !clientSecret || !callbackUrl || invalidValues.has(clientId) || invalidValues.has(clientSecret)) {
        throw (0, errorHandler_1.createError)('GitHub OAuth is not configured. Set GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, and GITHUB_CALLBACK_URL.', 503, 'OAUTH_NOT_CONFIGURED');
    }
    return { clientId, clientSecret, callbackUrl };
}
exports.default = router;
//# sourceMappingURL=auth.js.map