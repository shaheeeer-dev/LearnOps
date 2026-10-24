# GitHub OAuth setup

Create an OAuth App at [GitHub Developer settings](https://github.com/settings/developers). Use separate apps for local development and production.

| Environment | Homepage | Authorization callback URL |
| --- | --- | --- |
| Production | `https://www.learnops.dev` | `https://api.learnops.dev/api/auth/callback` |
| Local Compose | `http://localhost:3002` | `http://localhost:3000/api/auth/callback` |
| Local frontend dev server | `http://localhost:3001` | `http://localhost:3000/api/auth/callback` |

Set `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, and the matching `GITHUB_CALLBACK_URL` in the backend environment: Render for production, or root `.env` locally. Set `FRONTEND_URL` to the corresponding homepage; Compose uses `COMPOSE_FRONTEND_URL` instead.

The backend needs Redis and `OAUTH_TOKEN_ENCRYPTION_KEY` for encrypted GitHub tokens and single-use login state. Linking an account requires a recent login; start linking from the signed-in app.

CI uses fake OAuth credentials and mocked GitHub responses. Do not upload live OAuth secrets for tests. `scripts/set_github_secrets.sh` is retired. A personal access token is not required for user sign-in or portfolio creation; those use each user's OAuth authorization.

For deployment settings, see [DEPLOYMENT.md](DEPLOYMENT.md).
