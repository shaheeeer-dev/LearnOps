import axios from 'axios';
import { logger } from '../src/config/logger';
import { sendEmail, sendRegistrationVerificationEmail, sendVerificationCodeEmail, sendPasswordChangedEmail } from '../src/services/email.service';

jest.mock('axios');
jest.mock('../src/config/logger', () => ({ logger: { info: jest.fn(), error: jest.fn() } }));
const post = axios.post as jest.Mock;
const originalEnv = { ...process.env };
const message = { to: 'learner@example.com', subject: '123456 verify', text: 'secret-code', html: '<p>secret-code</p>' };
beforeEach(() => {
  jest.resetAllMocks();
  process.env.RESEND_API_KEY = 'test-private-key';
  process.env.EMAIL_FROM = 'LearnOps <no-reply@learnops.dev>';
});
afterEach(() => { process.env = { ...originalEnv }; });

it('sends the complete email via authenticated HTTPS with a bounded timeout', async () => {
  post.mockResolvedValue({ data: { id: 'email-id' } });
  expect(await sendEmail(message)).toBe(true);
  expect(post).toHaveBeenCalledWith('https://api.resend.com/emails', {
    ...message, to: [message.to], from: process.env.EMAIL_FROM,
  }, { headers: { Authorization: 'Bearer test-private-key', 'Content-Type': 'application/json' }, timeout: 10000, maxRedirects: 0 });
});
it('fails without credentials instead of simulating delivery', async () => {
  delete process.env.RESEND_API_KEY;
  expect(await sendEmail(message)).toBe(false);
  expect(post).not.toHaveBeenCalled();
});
it.each([401, 403, 429, 500])('handles provider status %s without logging credentials or OTPs', async status => {
  (axios.isAxiosError as unknown as jest.Mock).mockReturnValue(true);
  post.mockRejectedValue({ response: { status, data: message }, config: { key: 'test-private-key' } });
  expect(await sendEmail(message)).toBe(false);
  expect(logger.error).toHaveBeenCalledWith({ provider: 'resend', status }, expect.any(String));
  const logs = JSON.stringify([(logger.error as jest.Mock).mock.calls, (logger.info as jest.Mock).mock.calls]);
  for (const secret of ['123456', 'secret-code', 'test-private-key']) expect(logs).not.toContain(secret);
});
it('handles network timeouts', async () => {
  post.mockRejectedValue(new Error('timeout'));
  expect(await sendEmail(message)).toBe(false);
});
it('rejects a response without an email ID', async () => {
  post.mockResolvedValue({ data: {} });
  expect(await sendEmail(message)).toBe(false);
});
it('routes registration, security codes and password-change notifications through Resend', async () => {
  post.mockResolvedValue({ data: { id: 'email-id' } });
  expect(await sendRegistrationVerificationEmail(message.to, '123456')).toBe(true);
  expect(await sendVerificationCodeEmail(message.to, '654321')).toBe(true);
  expect(await sendPasswordChangedEmail(message.to)).toBe(true);
  expect(post).toHaveBeenCalledTimes(3);
  const logs = JSON.stringify((logger.info as jest.Mock).mock.calls);
  expect(logs).not.toContain('123456');
  expect(logs).not.toContain('654321');
});
