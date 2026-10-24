jest.mock('redis', () => ({ createClient: jest.fn(() => ({ on: jest.fn(), connect: jest.fn(), set: jest.fn(), get: jest.fn(), getDel: jest.fn() })) }));
jest.mock('../src/config/logger', () => ({ logger: { info: jest.fn(), error: jest.fn() } }));
import { encryptToken, decryptToken } from '../src/services/token-encryption';
import { redisClient, redisSet, redisGet, redisGetDel, connectRedis } from '../src/config/redis';
const key = 'gh_token:user-1';
beforeEach(() => {
  jest.clearAllMocks();
  process.env.OAUTH_TOKEN_ENCRYPTION_KEY = 'ab'.repeat(32);
});
it('round trips with randomized authenticated ciphertext', () => {
  const a = encryptToken('fake-github-token', key);
  expect(a).not.toContain('fake-github-token');
  expect(a).not.toBe(encryptToken('fake-github-token', key));
  expect(decryptToken(a, key)).toBe('fake-github-token');
});
it('rejects ciphertext copied to another account', () => {
  expect(decryptToken(encryptToken('fake-token', key), 'gh_token:user-2')).toBeNull();
});
it.each([1, 2, 3])('rejects tampering in envelope component %s', index => {
  const parts = encryptToken('fake-token', key).split(':');
  parts[index] = (parts[index][0] === '0' ? '1' : '0') + parts[index].slice(1);
  expect(decryptToken(parts.join(':'), key)).toBeNull();
});
it.each(['plaintext-token', '', 'v2:00:00:00', 'v1:xx:xx:xx'])('never accepts legacy or malformed token %s', value => {
  expect(decryptToken(value, key)).toBeNull();
});
it('rejects tokens encrypted with a different key', () => {
  const value = encryptToken('fake-token', key);
  process.env.OAUTH_TOKEN_ENCRYPTION_KEY = 'cd'.repeat(32);
  expect(decryptToken(value, key)).toBeNull();
});
it.each(['', 'short', 'zz'.repeat(32)])('fails closed before connecting with an invalid encryption key', async value => {
  process.env.OAUTH_TOKEN_ENCRYPTION_KEY = value;
  await expect(connectRedis()).rejects.toThrow('OAUTH_TOKEN_ENCRYPTION_KEY');
  expect(redisClient.connect).not.toHaveBeenCalled();
  expect(() => encryptToken('fake-token', key)).toThrow();
});
it('encrypts GitHub writes and preserves the TTL', async () => {
  await redisSet(key, 'fake-token', 28800);
  const [storedKey, value, options] = (redisClient.set as jest.Mock).mock.calls[0];
  expect(storedKey).toBe(key); expect(options).toEqual({ EX: 28800 });
  expect(value).not.toContain('fake-token'); expect(decryptToken(value, key)).toBe('fake-token');
});
it('decrypts GitHub reads, including atomic consumption', async () => {
  const value = encryptToken('fake-token', key);
  (redisClient.get as jest.Mock).mockResolvedValue(value);
  (redisClient.getDel as jest.Mock).mockResolvedValue(value);
  expect(await redisGet(key)).toBe('fake-token');
  expect(await redisGetDel(key)).toBe('fake-token');
});
it('treats old plaintext as an unavailable GitHub session', async () => {
  (redisClient.get as jest.Mock).mockResolvedValue('old-plaintext');
  expect(await redisGet(key)).toBeNull();
});
it('preserves OAuth state serialization and single-use reads', async () => {
  await redisSet('oauth_state:example', '{"action":"login"}', 600);
  expect(redisClient.set).toHaveBeenCalledWith('oauth_state:example', '{"action":"login"}', { EX: 600 });
  (redisClient.getDel as jest.Mock).mockResolvedValue('{"action":"login"}');
  expect(await redisGetDel('oauth_state:example')).toBe('{"action":"login"}');
});
