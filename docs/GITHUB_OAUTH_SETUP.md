# GitHub OAuth Setup for LearnOps

This document explains how to enable GitHub OAuth and repository secrets used by the CI and runtime.

Steps:

1. Create an OAuth App in GitHub
   - Go to https://github.com/settings/developers → OAuth Apps → New OAuth App
   - Homepage URL: `http://localhost:3002` when using Docker, or `http://localhost:3001` if you run the frontend directly
   - Authorization callback URL: `http://localhost:3000/api/auth/callback`
   - Save the `Client ID` and `Client Secret`.

2. Create a `.env` locally from `.env.example` and fill in `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, and `GITHUB_CALLBACK_URL`.

3. Push the values as GitHub repository secrets so CI jobs can access them:

   - Install and authenticate the GitHub CLI: `gh auth login`
   - Run the helper script: `bash scripts/set_github_secrets.sh`

   This script reads `.env` and sets `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` on the repo via the `gh` CLI.

4. (Optional) Create a `GITHUB_TOKEN` personal access token with `repo` scope and set it as a repository secret if you want server-side automation that needs a token.

Notes:
- The backend uses Redis to store per-user GitHub access tokens after OAuth login. CI uses the OAuth app values only to run flows that exchange codes during tests (if needed).
- For production deployment, use environment-level secrets or a secrets manager and ensure `GITHUB_CALLBACK_URL` matches the OAuth App configuration.
- If you see a GitHub 404 page during login, the callback URL or OAuth App credentials are usually mismatched.
