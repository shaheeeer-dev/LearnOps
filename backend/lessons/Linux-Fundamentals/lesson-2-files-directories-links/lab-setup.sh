#!/usr/bin/env bash
set -euo pipefail
LAB=/home/learner/workspace
mkdir -p "$LAB/reference" "$LAB/inbox" "$LAB/cleanup/empty-dir" /lesson/expected
printf 'Release plan: verify before deployment.\n' > "$LAB/reference/plan.txt"
printf 'Release version 1: ready for review.\n' > "$LAB/inbox/draft.txt"
printf 'Reference timestamp file.\n' > "$LAB/reference/timestamp.txt"
touch -t 202401021030.00 "$LAB/reference/timestamp.txt"
printf 'Obsolete practice file.\n' > "$LAB/cleanup/obsolete.txt"
printf 'Keep this file.\n' > "$LAB/cleanup/keep.txt"
cp "$LAB/reference/plan.txt" /lesson/expected/plan.txt
cp "$LAB/inbox/draft.txt" /lesson/expected/release.txt
cp "$LAB/cleanup/keep.txt" /lesson/expected/keep.txt
stat -c '%X %Y' "$LAB/reference/timestamp.txt" > /lesson/expected/timestamps.txt
chown -R learner:learner "$LAB"
chown -R root:root /lesson/expected "$LAB/reference"
chmod -R go-w /lesson/expected "$LAB/reference"
echo 'Files, Directories & Links exercises ready. See the lab objectives. No tasks are precompleted.'
