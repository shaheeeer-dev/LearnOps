# GitHub OAuth setup

Create a GitHub OAuth App at [GitHub Developer settings](https://github.com/settings/developers) for each environment. Use the public homepage and callback domains configured for your deployment.

| Environment | Homepage | Authorization callback URL |
| --- | --- | --- |
| Production | https://YOUR_FRONTEND_DOMAIN | https://YOUR_API_DOMAIN/api/auth/callback |
| Local Compose | http://localhost:3002 | http://localhost:3000/api/auth/callback |
| Local frontend dev server | http://localhost:3001 | http://localhost:3000/api/auth/callback |

Set GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, and the matching GITHUB_CALLBACK_URL in the backend environment. Set FRONTEND_URL to the matching homepage; Compose uses COMPOSE_FRONTEND_URL instead. Keep the client secret in the hosting platform's secret settings.

The backend needs Redis and OAUTH_TOKEN_ENCRYPTION_KEY for encrypted GitHub tokens and single-use login state. Linking an account requires a recent login; start linking from the signed-in app.

CI uses fake OAuth credentials and mocked GitHub responses. Do not upload live OAuth secrets for tests. A personal access token is not required for user sign-in or portfolio creation; those use each user's OAuth authorization.

For deployment settings, see [DEPLOYMENT.md](DEPLOYMENT.md).
