export function redisOptions() {
  const configured = process.env.REDIS_URL;
  if (!configured && process.env.NODE_ENV === 'production') {
    throw new Error('REDIS_URL is required in production');
  }
  const url = new URL(configured || 'redis://localhost:6379');
  if (!['redis:', 'rediss:'].includes(url.protocol)) throw new Error('REDIS_URL must use redis:// or rediss://');
  // node-redis lets URL credentials override separate options. Normalize them
  // into the URL so explicit environment credentials always take precedence.
  if (process.env.REDIS_USERNAME) url.username = encodeURIComponent(process.env.REDIS_USERNAME);
  if (process.env.REDIS_PASSWORD) url.password = encodeURIComponent(process.env.REDIS_PASSWORD);
  return { url: url.toString() };
}
