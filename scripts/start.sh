#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

echo "==> Building lab container image..."
docker build -t learnops-lab:latest -f backend/docker/Dockerfile.lab backend/docker

echo "==> Starting LearnOps stack..."
docker compose up --build "$@"
