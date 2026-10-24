#!/usr/bin/env bash
set -euo pipefail

echo "Running smoke tests against local services..."

BACKEND_URL="${BACKEND_HEALTH_URL:-http://localhost:3000/api/health}"
FRONTEND_URL="${SMOKE_FRONTEND_URL:-http://localhost:3002/}"

echo "Checking backend: $BACKEND_URL"
BACKEND_STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BACKEND_URL" || true)
if [ "$BACKEND_STATUS" != "200" ]; then
  echo "Backend health check failed with status: $BACKEND_STATUS"
  exit 2
fi

echo "Checking frontend: $FRONTEND_URL"
FRONTEND_STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$FRONTEND_URL" || true)
if [ "$FRONTEND_STATUS" != "200" ]; then
  echo "Frontend check failed with status: $FRONTEND_STATUS"
  exit 2
fi

echo "Smoke tests passed: backend and frontend responded with 200 OK."
