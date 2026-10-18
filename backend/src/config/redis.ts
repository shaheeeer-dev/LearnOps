import { createClient } from 'redis';
import { logger } from '../config/logger';

export const redisClient = createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379',
});

redisClient.on('error', (err) => {
  logger.error(err, 'Redis client error');
});

export async function connectRedis(): Promise<void> {
  await redisClient.connect();
  logger.info('✅ Redis connected');
}

/** Store a value with optional TTL (seconds) */
export async function redisSet(
  key: string,
  value: string,
  ttlSeconds?: number
): Promise<void> {
  if (ttlSeconds) {
    await redisClient.set(key, value, { EX: ttlSeconds });
  } else {
    await redisClient.set(key, value);
  }
}

export async function redisGet(key: string): Promise<string | null> {
  return redisClient.get(key);
}

export async function redisDel(key: string): Promise<void> {
  await redisClient.del(key);
}

/** Atomically consume a single-use value (Redis 6.2+). */
export async function redisGetDel(key: string): Promise<string | null> {
  return redisClient.getDel(key);
}
