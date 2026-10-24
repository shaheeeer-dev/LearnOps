import { frontendUrl, isOriginAllowed, validateRuntimeConfig } from '../src/config/runtime';
import { redisOptions } from '../src/config/redis-options';
import { createClient } from 'redis';

const originalEnv = process.env;
beforeEach(() => { process.env = { NODE_ENV: 'production' }; });
afterEach(() => { process.env = originalEnv; });

it('uses the deployed frontend for production redirects', () => {
  expect(frontendUrl()).toBe('https://www.learnops.dev');
  process.env.FRONTEND_URL = 'https://custom.example/';
  expect(frontendUrl()).toBe('https://custom.example');
});
it('permits local Compose origins only outside production', () => {
  expect(isOriginAllowed('http://localhost:3002')).toBe(false);
  process.env.NODE_ENV = 'development';
  expect(frontendUrl()).toBe('http://localhost:3001');
  expect(isOriginAllowed('http://localhost:3002')).toBe(true);
});
it('requires exact production origins rather than a broad Vercel wildcard', () => {
  expect(isOriginAllowed('https://www.learnops.dev')).toBe(true);
  expect(isOriginAllowed('https://learnops-attacker.vercel.app')).toBe(false);
  expect(isOriginAllowed('https://www.learnops.dev.attacker.example')).toBe(false);
  process.env.CORS_ALLOWED_ORIGINS = 'https://preview.example, https://second.example';
  expect(isOriginAllowed('https://preview.example')).toBe(true);
  expect(isOriginAllowed('https://second.example')).toBe(true);
});
it.each(['', 'short', 'change_this_to_a_random_32_plus_character_string'])('rejects missing or example JWT secrets', secret => {
  process.env.JWT_SECRET = secret;
  expect(validateRuntimeConfig).toThrow('JWT_SECRET');
});
it('accepts a non-placeholder JWT secret', () => {
  process.env.JWT_SECRET = 'a4f9c38e27d16b05'.repeat(4);
  expect(validateRuntimeConfig).not.toThrow();
});
it('requires a production Redis endpoint', () => {
  expect(redisOptions).toThrow('REDIS_URL');
  process.env.NODE_ENV = 'development';
  expect(redisOptions().url).toBe('redis://localhost:6379');
});
it('rejects non-Redis protocols', () => {
  process.env.REDIS_URL = 'https://example.com';
  expect(redisOptions).toThrow('redis:// or rediss://');
});
it('overrides URL credentials with explicit ACL credentials, including reserved characters', () => {
  process.env.REDIS_URL = 'rediss://default:old@cache.example:6379';
  process.env.REDIS_USERNAME = 'learnops';
  process.env.REDIS_PASSWORD = 'new@pass:/%?#';
  const client = createClient(redisOptions());
  expect(client.options?.username).toBe('learnops');
  expect(client.options?.password).toBe('new@pass:/%?#');
  expect(client.options?.socket).toMatchObject({ tls: true, host: 'cache.example', port: 6379 });
});
it('preserves embedded credentials when separate credentials are absent', () => {
  process.env.REDIS_URL = 'rediss://app:encoded%40password@cache.example:6379';
  const client = createClient(redisOptions());
  expect(client.options?.username).toBe('app');
  expect(client.options?.password).toBe('encoded@password');
});
