jest.mock('../src/config/database', () => ({ query: jest.fn(), queryOne: jest.fn() }));
jest.mock('../src/config/redis', () => ({ redisSet: jest.fn(), redisGetDel: jest.fn(), redisDel: jest.fn() }));
jest.mock('../src/services/email.service', () => ({}));
jest.mock('../src/services/cloudinary.service', () => ({}));
jest.mock('../src/config/logger', () => ({ logger: { error: jest.fn() } }));
jest.mock('axios');
import express from 'express';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import axios from 'axios';
import auth from '../src/routes/auth';
import { query, queryOne } from '../src/config/database';
import { redisSet, redisGetDel } from '../src/config/redis';
import { errorHandler } from '../src/middleware/errorHandler';
const app = express();
app.use('/api/auth', auth);
app.use(errorHandler);
const cache = new Map<string, string>();
const user = { id: 'user-1', github_username: 'learner' };
const secret = 'oauth-test-secret';
const token = (iat = Math.floor(Date.now() / 1000)) => jwt.sign({ userId: user.id, iat }, secret, { expiresIn: '24h' });
beforeEach(() => {
  jest.resetAllMocks(); cache.clear();
  Object.assign(process.env, { JWT_SECRET: secret, GITHUB_CLIENT_ID: 'test-id', GITHUB_CLIENT_SECRET: 'test-secret', GITHUB_CALLBACK_URL: 'https://api.example.test/api/auth/callback', FRONTEND_URL: 'https://example.test' });
  (redisSet as jest.Mock).mockImplementation(async (key, value) => { cache.set(key, value); });
  (redisGetDel as jest.Mock).mockImplementation(async key => { const value = cache.get(key) ?? null; cache.delete(key); return value; });
  (queryOne as jest.Mock).mockImplementation(async sql => sql.includes('AND id !=') ? null : user);
  (query as jest.Mock).mockResolvedValue([user]);
  (axios.post as jest.Mock).mockResolvedValue({ data: { access_token: 'fake-access' } });
  (axios.get as jest.Mock).mockResolvedValue({ data: { id: 123, login: 'learner' } });
});
async function begin(link = false) {
  const response = link ? await request(app).post('/api/auth/github/link').set('Authorization', `Bearer ${token()}`) : await request(app).get('/api/auth/github');
  expect(response.status).toBe(link ? 200 : 302);
  return { state: new URL(link ? response.body.url : response.headers.location).searchParams.get('state')!, cookie: response.headers['set-cookie'][0].split(';')[0], response };
}
const callback = (state: string, cookie?: string) => {
  const req = request(app).get('/api/auth/callback').query({ code: 'fake-code', state });
  return cookie ? req.set('Cookie', cookie) : req;
};
it('rejects the original forged link state before external calls or DB writes', async () => {
  expect((await callback('link:user-1')).status).toBe(400);
  expect(axios.post).not.toHaveBeenCalled(); expect(query).not.toHaveBeenCalled();
});
it('issues unique opaque state and a secure scoped HttpOnly SameSite cookie with TTL', async () => {
  const a = await begin(true); const b = await begin(true);
  expect(a.state).toMatch(/^[a-f0-9]{64}$/); expect(a.state).not.toBe(b.state);
  for (const part of ['HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/api/auth/callback']) expect(a.response.headers['set-cookie'][0]).toContain(part);
  expect(redisSet).toHaveBeenCalledWith(expect.stringMatching(/^oauth_state:/), expect.any(String), 600);
});
it.each([undefined, 'learnops_oauth=' + 'a'.repeat(64)])('rejects missing/wrong cookie without consuming the valid flow', async cookie => {
  const flow = await begin(true);
  expect((await callback(flow.state, cookie)).status).toBe(400); expect(axios.post).not.toHaveBeenCalled();
  expect((await callback(flow.state, flow.cookie)).status).toBe(302);
});
it('rejects swapped state between browsers', async () => {
  const a = await begin(true); const b = await begin(true);
  expect((await callback(a.state, b.cookie)).status).toBe(400); expect(axios.post).not.toHaveBeenCalled();
});
it('rejects expired records', async () => {
  const flow = await begin();
  for (const [key, value] of cache) cache.set(key, JSON.stringify({ ...JSON.parse(value), expiresAt: Date.now() - 1 }));
  expect((await callback(flow.state, flow.cookie)).status).toBe(400); expect(axios.post).not.toHaveBeenCalled();
});
it('links only the server-recorded account and rejects replay', async () => {
  const flow = await begin(true); const first = await callback(flow.state, flow.cookie);
  expect(first.status).toBe(302);
  expect((query as jest.Mock).mock.calls.find(([sql]) => sql.includes('UPDATE users'))[1][3]).toBe(user.id);
  expect(jwt.verify(new URL(first.headers.location).searchParams.get('token')!, secret)).toMatchObject({ userId: user.id });
  expect((await callback(flow.state, flow.cookie)).status).toBe(400); expect(axios.post).toHaveBeenCalledTimes(1);
});
it('allows only one concurrent callback to exchange a code', async () => {
  const flow = await begin(true);
  const results = await Promise.all([callback(flow.state, flow.cookie), callback(flow.state, flow.cookie)]);
  expect(results.map(r => r.status).sort()).toEqual([302, 400]); expect(axios.post).toHaveBeenCalledTimes(1);
});
it('allows normal GitHub login with valid browser state', async () => {
  const flow = await begin(); expect((await callback(flow.state, flow.cookie)).status).toBe(302);
});
it.each(['missing', 'invalid', 'old', 'future', 'no-iat'])('rejects %s linking credentials', async kind => {
  const now = Math.floor(Date.now() / 1000);
  const value = kind === 'missing' ? undefined : kind === 'invalid' ? 'bad' : kind === 'no-iat' ? jwt.sign({ userId: user.id }, secret, { noTimestamp: true }) : token(now + (kind === 'future' ? 60 : -301));
  const req = request(app).post('/api/auth/github/link');
  const res = await (value ? req.set('Authorization', `Bearer ${value}`) : req);
  expect(res.status).toBe(401); expect(['REAUTH_REQUIRED', 'UNAUTHORIZED', 'TOKEN_INVALID']).toContain(res.body.code); expect(redisSet).not.toHaveBeenCalled();
});
it('does not refresh authentication age through linking', async () => {
  const iat = Math.floor(Date.now() / 1000) - 120;
  const start = await request(app).post('/api/auth/github/link').set('Authorization', `Bearer ${token(iat)}`);
  const result = await callback(new URL(start.body.url).searchParams.get('state')!, start.headers['set-cookie'][0].split(';')[0]);
  expect(jwt.verify(new URL(result.headers.location).searchParams.get('token')!, secret)).toMatchObject({ iat });
});
it('fails closed when the linking account no longer exists', async () => {
  const flow = await begin(true); (queryOne as jest.Mock).mockResolvedValue(null);
  expect((await callback(flow.state, flow.cookie)).status).toBe(401); expect(query).not.toHaveBeenCalled();
});
it('fails closed when Redis is unavailable', async () => {
  const flow = await begin(true); (redisGetDel as jest.Mock).mockRejectedValue(new Error('unavailable'));
  expect((await callback(flow.state, flow.cookie)).status).toBe(500); expect(axios.post).not.toHaveBeenCalled();
});

it('rejects legacy URL-based link initiation even with a valid token', async () => {
  const res = await request(app).get('/api/auth/github').query({ action: 'link', token: token() });
  expect(res.status).toBe(400);
  expect(redisSet).not.toHaveBeenCalled();
});
