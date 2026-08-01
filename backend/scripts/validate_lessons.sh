#!/usr/bin/env bash
set -e
ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
LESSONS_DIR="$ROOT_DIR/lessons"

echo "Validating lessons in $LESSONS_DIR"
ERRORS=0

for course_dir in "$LESSONS_DIR"/*/; do
  [ -d "$course_dir" ] || continue
  course_name=$(basename "$course_dir")
  echo "Course: $course_name"

  for lesson_dir in "$course_dir"*/; do
    [ -d "$lesson_dir" ] || continue
    name=$(basename "$lesson_dir")
    echo "- Checking $name"

    existing_files=0
    for f in content.md lab-setup.sh validation.sh metadata.json quiz.json scenarios.json; do
      if [ -e "$lesson_dir/$f" ]; then
        existing_files=$((existing_files+1))
      fi
    done

    if [ "$existing_files" -eq 0 ]; then
      echo "  Skipping empty lesson directory"
      continue
    fi

    for f in content.md lab-setup.sh validation.sh metadata.json quiz.json scenarios.json; do
      if [ ! -e "$lesson_dir/$f" ]; then
        echo "  MISSING: $f in $name"
        ERRORS=$((ERRORS+1))
      fi
    done
  done
done

if [ "$ERRORS" -eq 0 ]; then
  echo "All lessons have required files."
  exit 0
else
  echo "Found $ERRORS missing files across lessons."
  exit 2
fi
