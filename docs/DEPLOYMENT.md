# LearnOps deployment settings

The frontend is on Vercel, the API on Render, PostgreSQL on Supabase, and Redis on Upstash. Root `.env` is for local development; it is not uploaded automatically to these services.

## Render → LearnOps → Environment

Keep existing secret values when updating configuration. Changing the token encryption key without a migration makes existing stored GitHub tokens unreadable. Changing JWT_SECRET signs out existing sessions.

| Variable | Production value |
| --- | --- |
| `NODE_ENV` | `production` |
| `FRONTEND_URL` | `https://www.learnops.dev` |
| `PUBLIC_APP_URL` | `https://www.learnops.dev` |
| `GITHUB_CALLBACK_URL` | `https://api.learnops.dev/api/auth/callback` |
| `DATABASE_URL` | Supabase connection URL with the database password; keep private |
| `REDIS_URL` | `rediss://leading-koi-116060.upstash.io:6379` |
| `REDIS_USERNAME` | `learnops` (the restricted Upstash ACL user) |
| `REDIS_PASSWORD` | That ACL user's generated password |
| `JWT_SECRET` | Your existing unique random secret, at least 32 characters |
| `JWT_EXPIRES_IN` | `24h` |
| `OAUTH_TOKEN_ENCRYPTION_KEY` | Your existing independent 64-character hex key |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | Production GitHub OAuth app credentials |
| `RESEND_API_KEY`, `EMAIL_FROM` | Resend API key and verified sender, e.g. `LearnOps <no-reply@learnops.dev>` |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Avatar upload credentials |
| `CLOUDINARY_UPLOAD_PRESET` | Optional upload preset |
| `LOG_LEVEL` | `info` |
| `LAB_IMAGE` | `learnops-lab:latest`; lab orchestration requires a reachable Docker daemon and this image |
| `CORS_ALLOWED_ORIGINS` | Optional exact additional frontend origins separated by commas |

SMTP variables and `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` are unused and unnecessary. Render supplies `PORT`. `POSTGRES_PASSWORD` and `COMPOSE_*` variables are for local Compose, not this hosted setup. Explicit Redis username/password variables override any credentials embedded in REDIS_URL.

## Vercel → project → Settings → Environment Variables

Set `NEXT_PUBLIC_API_URL=https://api.learnops.dev/api` and `NEXT_PUBLIC_WS_URL=https://api.learnops.dev`, then redeploy. These values are embedded during the frontend build. Backend credentials must never be added with a `NEXT_PUBLIC_` prefix.

Production defaults use these public endpoints if the two variables are absent. Local development defaults continue to use localhost. Vercel preview domains must be explicitly listed in the backend's `CORS_ALLOWED_ORIGINS` if needed; arbitrary preview origins are not allowed.

## Supabase and Upstash

The hosted services do not use the local Compose port configuration. Supabase network restrictions must allow Render's outbound ranges shown in its dashboard. The currently configured ranges are `74.220.52.0/24` and `74.220.60.0/24`; verify them there if the service moves regions. Other direct database clients, including migrations run from your computer, need their own allowed address.

This application uses direct PostgreSQL connections, not the Supabase Data API. Keep the unused Data API disabled. This does not enable row-level security or replace application authorization.

Upstash uses TLS and the restricted `learnops` ACL user. Its rules are `on ~gh_token:* ~oauth_state:* -@all +ping +get +set +del +getdel`. Upstash does not support the local Redis `+client|setinfo` ACL modifier. Keep admin credentials separate from the app.

After redeploying, test sign-in, the learning dashboard, email verification, avatar uploads, and any available terminal features. A successful login alone does not verify every integration.
