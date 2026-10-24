// NEXT_PUBLIC values are bundled at build time. Keep direct property access
// so Next.js can replace them in browser bundles.
export const API_URL = (process.env.NEXT_PUBLIC_API_URL ||
  (process.env.NODE_ENV === 'production' ? 'https://api.learnops.dev/api' : 'http://localhost:3000/api')).replace(/\/$/, '');
export const WS_URL = (process.env.NEXT_PUBLIC_WS_URL || new URL(API_URL).origin).replace(/\/$/, '');
