jest.mock('../src/config/database', () => ({ query: jest.fn(), queryOne: jest.fn() }));
jest.mock('../src/config/redis', () => ({ redisSet: jest.fn(), redisDel: jest.fn() }));
jest.mock('../src/services/email.service', () => ({ sendVerificationCodeEmail: jest.fn(), sendPasswordChangedEmail: jest.fn(), sendRegistrationVerificationEmail: jest.fn() }));
jest.mock('../src/services/cloudinary.service', () => ({}));
jest.mock('../src/config/logger', () => ({ logger: { info: jest.fn(), error: jest.fn() } }));
import express from 'express';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import auth from '../src/routes/auth';
import { query, queryOne } from '../src/config/database';
import { sendVerificationCodeEmail } from '../src/services/email.service';
import { errorHandler } from '../src/middleware/errorHandler';
process.env.JWT_SECRET = 'profile-verification-test';
const app = express();
app.use(express.json());
app.use('/auth', auth);
app.use(errorHandler);
const token = `Bearer ${jwt.sign({ userId: 'user-1' }, process.env.JWT_SECRET)}`;
let savedEmail: string | null;
let valid: boolean;
beforeEach(() => {
  jest.clearAllMocks();
  savedEmail = null;
  valid = true;
  (sendVerificationCodeEmail as jest.Mock).mockResolvedValue(true);
  (query as jest.Mock).mockResolvedValue([{ id: 'user-1' }]);
  (queryOne as jest.Mock).mockImplementation(async (sql: string) => {
    if (sql.includes('lower(email)')) return null;
    if (sql.startsWith('DELETE FROM verification_codes')) {
      const result = valid ? { id: 'code-1' } : null;
      valid = false;
      return result;
    }
    return { id: 'user-1', email: savedEmail, github_id: 'github-1', display_name: 'Learner' };
  });
});
const updates = () => (query as jest.Mock).mock.calls.filter(([sql]) => sql.startsWith('UPDATE users'));
it('sends to the normalized proposed address without saving it', async () => {
  const res = await request(app).post('/auth/send-verification-code').set('Authorization', token).send({ email: ' New@Example.com ' });
  expect(res.status).toBe(200);
  expect(sendVerificationCodeEmail).toHaveBeenCalledWith('new@example.com', expect.stringMatching(/^\d{6}$/), 'Learner');
  expect(query).toHaveBeenCalledWith(expect.stringContaining('target_email'), [expect.any(String), 'user-1', expect.any(String), 'email_add', expect.any(Date), 'new@example.com']);
  expect(updates()).toHaveLength(0);
});
it('rejects first-email saves without a code', async () => {
  const res = await request(app).patch('/auth/me').set('Authorization', token).send({ email: 'new@example.com' });
  expect(res.status).toBe(422);
  expect(updates()).toHaveLength(0);
});
it('rejects invalid or expired codes without locking the address', async () => {
  valid = false;
  const res = await request(app).patch('/auth/me').set('Authorization', token).send({ email: 'new@example.com', verificationCode: '123456' });
  expect(res.status).toBe(400);
  expect(updates()).toHaveLength(0);
});
it('binds the code to the proposed email and purpose and marks the saved email verified', async () => {
  const res = await request(app).patch('/auth/me').set('Authorization', token).send({ email: ' New@Example.com ', verificationCode: '123456' });
  expect(res.status).toBe(200);
  expect(queryOne).toHaveBeenCalledWith(expect.stringContaining('target_email IS NOT DISTINCT FROM $4'), ['user-1', '123456', 'email_add', 'new@example.com']);
  expect(updates()[0][0]).toContain('email_verified = TRUE');
  expect(updates()[0][0]).toContain('AND email IS NOT DISTINCT FROM');
});
it('rejects an address swap instead of applying a code sent elsewhere', async () => {
  (queryOne as jest.Mock).mockImplementation(async (sql: string, values: unknown[]) => {
    if (sql.includes('lower(email)')) return null;
    if (sql.startsWith('DELETE FROM verification_codes')) return values[3] === 'original@example.com' ? { id: 'code' } : null;
    return { id: 'user-1', email: null, github_id: 'github-1' };
  });
  const res = await request(app).patch('/auth/me').set('Authorization', token).send({ email: 'different@example.com', verificationCode: '123456' });
  expect(res.status).toBe(400);
  expect(updates()).toHaveLength(0);
});
it('consumes the code once', async () => {
  const submit = () => request(app).patch('/auth/me').set('Authorization', token).send({ email: 'new@example.com', verificationCode: '123456' });
  expect((await submit()).status).toBe(200);
  expect((await submit()).status).toBe(400);
  expect(updates()).toHaveLength(1);
});
it('removes the pending code on delivery failure without saving the email', async () => {
  (sendVerificationCodeEmail as jest.Mock).mockResolvedValue(false);
  const res = await request(app).post('/auth/send-verification-code').set('Authorization', token).send({ email: 'new@example.com' });
  expect(res.status).toBe(503);
  expect(query).toHaveBeenLastCalledWith('DELETE FROM verification_codes WHERE id = $1', [expect.any(String)]);
  expect(updates()).toHaveLength(0);
});
it('keeps existing email verification addressed to the registered email', async () => {
  savedEmail = 'existing@example.com';
  const res = await request(app).post('/auth/send-verification-code').set('Authorization', token);
  expect(res.status).toBe(200);
  expect(sendVerificationCodeEmail).toHaveBeenCalledWith(savedEmail, expect.any(String), 'Learner');
});
it('does not let profile updates replace an already locked email', async () => {
  savedEmail = 'existing@example.com';
  const res = await request(app).patch('/auth/me').set('Authorization', token).send({ email: 'other@example.com', verificationCode: '123456' });
  expect(res.status).toBe(409);
  expect(updates()).toHaveLength(0);
});
it('allows a GitHub account to update its name without adding email', async () => {
  const res = await request(app).patch('/auth/me').set('Authorization', token).send({ displayName: 'Updated' });
  expect(res.status).toBe(200);
});
it.each(['invalid', '', 123])('rejects malformed destinations %s', async email => {
  const res = await request(app).post('/auth/send-verification-code').set('Authorization', token).send({ email });
  expect(res.status).toBe(400);
  expect(sendVerificationCodeEmail).not.toHaveBeenCalled();
});

it('rejects an address already registered to another account', async () => {
  (queryOne as jest.Mock).mockImplementation(async (sql: string) => sql.includes('lower(email)') ? { id: 'other' } : { id: 'user-1', email: null });
  const res = await request(app).post('/auth/send-verification-code').set('Authorization', token).send({ email: 'taken@example.com' });
  expect(res.status).toBe(409);
  expect(sendVerificationCodeEmail).not.toHaveBeenCalled();
  expect(updates()).toHaveLength(0);
});
it('does not overwrite an email saved by a concurrent request', async () => {
  (query as jest.Mock).mockResolvedValue([]);
  const res = await request(app).patch('/auth/me').set('Authorization', token).send({ email: 'new@example.com', verificationCode: '123456' });
  expect(res.status).toBe(409);
  expect(res.body.code).toBe('PROFILE_CHANGED');
});
