import { createClient } from 'redis';
import { encryptToken, decryptToken, validateTokenEncryptionKey } from '../services/token-encryption';
import { logger } from '../config/logger';

export const redisClient = createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379',
  ...(process.env.REDIS_USERNAME && { username: process.env.REDIS_USERNAME }),
  ...(process.env.REDIS_PASSWORD && { password: process.env.REDIS_PASSWORD }),
});

redisClient.on('error', (err) => {
  logger.error(err, 'Redis client error');
});

export async function connectRedis(): Promise<void> {
  validateTokenEncryptionKey();
  await redisClient.connect();
  logger.info('✅ Redis connected');
}

/** Store a value with optional TTL (seconds) */
export async function redisSet(
  key: string,
  value: string,
  ttlSeconds?: number
): Promise<void> {
  if (key.startsWith('gh_token:')) value = encryptToken(value, key);
  if (ttlSeconds) {
    await redisClient.set(key, value, { EX: ttlSeconds });
  } else {
    await redisClient.set(key, value);
  }
}

export async function redisGet(key: string): Promise<string | null> {
  const value = await redisClient.get(key);
  return value !== null && key.startsWith('gh_token:') ? decryptToken(value, key) : value;
}

export async function redisDel(key: string): Promise<void> {
  await redisClient.del(key);
}

/** Atomically consume a single-use value (Redis 6.2+). */
export async function redisGetDel(key: string): Promise<string | null> {
  const value = await redisClient.getDel(key);
  return value !== null && key.startsWith('gh_token:') ? decryptToken(value, key) : value;
}
