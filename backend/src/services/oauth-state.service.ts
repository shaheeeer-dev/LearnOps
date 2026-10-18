import { createHash, randomBytes } from 'crypto';
import { Request, Response } from 'express';
import { redisSet, redisGetDel } from '../config/redis';
import { createError } from '../middleware/errorHandler';

const TTL_SECONDS = 10 * 60;
const COOKIE_NAME = 'learnops_oauth';
const COOKIE_PATH = '/api/auth/callback';
const NONCE = /^[a-f0-9]{64}$/;

export type OAuthIntent = { action: 'login' } | { action: 'link'; userId: string; authenticatedAt: number };

function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production' || process.env.GITHUB_CALLBACK_URL?.startsWith('https:') === true,
    sameSite: 'lax' as const,
    path: COOKIE_PATH,
  };
}

function stateKey(state: string, browser: string): string {
  // Neither nonce alone can redeem a flow. A different browser cannot consume it.
  const digest = createHash('sha256').update(`${state}:${browser}`).digest('hex');
  return `oauth_state:${digest}`;
}

export async function beginOAuth(res: Response, intent: OAuthIntent): Promise<string> {
  const state = randomBytes(32).toString('hex');
  const browser = randomBytes(32).toString('hex');
  await redisSet(stateKey(state, browser), JSON.stringify({ ...intent, expiresAt: Date.now() + TTL_SECONDS * 1000 }), TTL_SECONDS);
  res.cookie(COOKIE_NAME, browser, { ...cookieOptions(), maxAge: TTL_SECONDS * 1000 });
  return state;
}

export async function consumeOAuth(req: Request, res: Response): Promise<OAuthIntent> {
  const state = req.query.state;
  const cookies = (req.headers.cookie || '').split(';').map(value => value.trim());
  const matches = cookies.filter(value => value.startsWith(`${COOKIE_NAME}=`));
  const browser = matches.length === 1 ? matches[0].slice(COOKIE_NAME.length + 1) : '';
  const invalid = () => createError('Invalid or expired GitHub sign-in. Please start again.', 400, 'OAUTH_STATE_INVALID');
  if (typeof state !== 'string' || !NONCE.test(state) || !NONCE.test(browser)) throw invalid();
  const saved = await redisGetDel(stateKey(state, browser));
  if (!saved) throw invalid();
  res.clearCookie(COOKIE_NAME, cookieOptions());
  const intent = JSON.parse(saved);
  if (typeof intent.expiresAt !== 'number' || intent.expiresAt <= Date.now()) throw invalid();
  if (intent.action === 'login') return { action: 'login' };
  if (intent.action === 'link' && typeof intent.userId === 'string' && intent.userId &&
      typeof intent.authenticatedAt === 'number' && Number.isFinite(intent.authenticatedAt)) {
    return { action: 'link', userId: intent.userId, authenticatedAt: intent.authenticatedAt };
  }
  throw invalid();
}
