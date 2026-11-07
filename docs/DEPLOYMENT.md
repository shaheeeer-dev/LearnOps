# LearnOps deployment settings

This guide uses Render for the backend and Vercel for the frontend as examples. Configure production values in your hosting dashboards. The repository's root .env file is for local development and is not uploaded automatically.

Keep existing secret values when updating configuration. Changing the token-encryption key without a migration makes stored GitHub tokens unreadable. Changing JWT_SECRET invalidates existing sessions.

## Backend hosting environment

Set these values on your backend service. Use your own production domains and provider-issued connection values.

| Variable | Value |
| --- | --- |
| NODE_ENV | production |
| FRONTEND_URL | https://YOUR_FRONTEND_DOMAIN |
| PUBLIC_APP_URL | https://YOUR_FRONTEND_DOMAIN |
| GITHUB_CALLBACK_URL | https://YOUR_API_DOMAIN/api/auth/callback |
| DATABASE_URL | Managed PostgreSQL connection string; keep secret |
| REDIS_URL | rediss://YOUR_MANAGED_REDIS_HOST:6379 |
| REDIS_USERNAME | Managed Redis application username, if required |
| REDIS_PASSWORD | Managed Redis application password; keep secret |
| JWT_SECRET | Unique random secret of at least 32 characters |
| JWT_EXPIRES_IN | 24h |
| OAUTH_TOKEN_ENCRYPTION_KEY | Independent 64-character hex key |
| GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET | Production OAuth application credentials |
| RESEND_API_KEY, EMAIL_FROM | Provider key and a verified sender for YOUR_DOMAIN |
| CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET | Optional upload credentials |
| CLOUDINARY_UPLOAD_PRESET | Optional upload preset |
| LOG_LEVEL | info |
| LAB_IMAGE | learnops-lab:latest |
| CORS_ALLOWED_ORIGINS | Optional exact additional frontend origins, separated by commas |

Render supplies PORT. POSTGRES_PASSWORD and COMPOSE_* are used by local Compose, not the hosted backend. Do not commit production connection strings, credentials, tokens, keys, hostnames, or IP addresses.

## VPS lab host

The backend can create labs on a separate VPS over SSH. Follow the reusable [VPS lab host setup and replacement runbook](VPS_LAB_HOST.md). It uses placeholders for host-specific values; keep the IP address, SSH keys, and host fingerprint in provider settings and secret storage.

## Frontend hosting environment

For the frontend service, set:

| Variable | Value |
| --- | --- |
| NEXT_PUBLIC_API_URL | https://YOUR_API_DOMAIN/api |
| NEXT_PUBLIC_WS_URL | https://YOUR_API_DOMAIN |

These values are embedded during the frontend build. Never put backend credentials in a variable beginning with NEXT_PUBLIC_.

## Managed database and cache

Allow the backend's current outbound IP ranges in the managed database firewall when required. Read those ranges from the hosting provider's dashboard when configuring or replacing a service; don't copy live ranges into this repository.

Use TLS for managed Redis connections and an application credential with only the commands and key access the application needs. Keep provider administrator credentials separate from the app. Store all database and cache connection values in the backend hosting platform's secret settings.

After deployment, verify sign-in, the learning dashboard, email verification, avatar uploads, and lab terminal features. A successful login alone does not verify every integration.
