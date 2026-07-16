#!/usr/bin/env bash
set -euo pipefail

echo "=== LearnOps: Complete Phase 1 — automated script ==="

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT_DIR"

echo "1) Install backend deps and run tests"
(cd backend && npm ci --no-audit --no-fund && npm test)

echo "2) Install frontend deps and build"
(cd frontend && npm ci --no-audit --no-fund && npm run build)

echo "3) Build Docker images and start Compose"
docker-compose build --no-cache
docker-compose up -d

echo "4) Run repository smoke tests"
bash ./scripts/smoke_test.sh

echo "Phase 1 complete locally. Backend: http://localhost:3000  Frontend: http://localhost:3002"
echo "If you need me to push or open PRs for additional changes, tell me which branch to use."
