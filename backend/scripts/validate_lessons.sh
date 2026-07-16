#!/usr/bin/env bash
set -e
ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
LESSONS_DIR="$ROOT_DIR/lessons"

echo "Validating lessons in $LESSONS_DIR"
ERRORS=0

for d in "$LESSONS_DIR"/*/; do
  [ -d "$d" ] || continue
  name=$(basename "$d")
  echo "- Checking $name"
  for f in content.md lab-setup.sh validation.sh metadata.json quiz.json scenarios.json; do
    if [ ! -e "$d/$f" ]; then
      echo "  MISSING: $f in $name"
      ERRORS=$((ERRORS+1))
    fi
  done
done

if [ "$ERRORS" -eq 0 ]; then
  echo "All lessons have required files."
  exit 0
else
  echo "Found $ERRORS missing files across lessons."
  exit 2
fi
