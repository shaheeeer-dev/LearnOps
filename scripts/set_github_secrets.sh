#!/usr/bin/env bash
set -euo pipefail

# Read .env and push selected GitHub OAuth secrets to the repository using gh CLI.
# Requires: GitHub CLI authenticated (gh auth login) and permission to set repo secrets.

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT_DIR"

if ! command -v gh >/dev/null 2>&1; then
  echo "gh CLI not found. Install from https://github.com/cli/cli and authenticate first." >&2
  exit 1
fi

if [ ! -f .env ]; then
  echo ".env file not found in repo root. Create it from .env.example and populate values." >&2
  exit 1
fi

echo "Setting GitHub repository secrets from .env (GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET)..."

set -a
source .env
set +a

repo_full="$(git config --get remote.origin.url)"
# Normalize repo path for gh
repo_full=$(echo "$repo_full" | sed -E 's#(git@github.com:|https://github.com/)([^/]+/[^/.]+)(.git)?#\2#')

if [ -z "$repo_full" ]; then
  echo "Failed to determine repo path from git remote." >&2
  exit 1
fi

echo "Repository: $repo_full"

if [ -n "${GITHUB_CLIENT_ID:-}" ]; then
  echo "$GITHUB_CLIENT_ID" | gh secret set GITHUB_CLIENT_ID -R "$repo_full"
fi

if [ -n "${GITHUB_CLIENT_SECRET:-}" ]; then
  echo "$GITHUB_CLIENT_SECRET" | gh secret set GITHUB_CLIENT_SECRET -R "$repo_full"
fi

echo "Secrets set. Note: GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET are repository secrets; the app still needs the OAuth App settings to be configured in GitHub Developer settings (Homepage and Callback URL)."

echo "If you want to set a server-side token for deployments or automation, set a secret named GITHUB_TOKEN (personal access token with repo scopes) similarly." 

exit 0
