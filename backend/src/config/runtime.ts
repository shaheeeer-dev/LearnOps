export function frontendUrl(): string {
  return (process.env.FRONTEND_URL || (process.env.NODE_ENV === 'production'
    ? 'https://www.learnops.dev' : 'http://localhost:3001')).replace(/\/$/, '');
}

export function isOriginAllowed(origin: string | undefined): boolean {
  if (!origin) return true;
  const allowed = [frontendUrl(), 'https://learnops.dev', 'https://www.learnops.dev',
    ...(process.env.NODE_ENV !== 'production' ? ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:3002'] : []),
    ...(process.env.CORS_ALLOWED_ORIGINS || '').split(',').map(value => value.trim()).filter(Boolean),
  ];
  return allowed.includes(origin.replace(/\/$/, ''));
}

export function validateRuntimeConfig(): void {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32 || /change_this|your_.*secret|test_secret/i.test(secret)) {
    throw new Error('JWT_SECRET must be a unique secret of at least 32 characters, not an example value');
  }
}
