#!/usr/bin/env bash
set -euo pipefail
getent group webteam >/dev/null || groupadd webteam
id reviewer >/dev/null 2>&1 || useradd -r -s /usr/sbin/nologin reviewer
id teammate >/dev/null 2>&1 || useradd -r -s /usr/sbin/nologin teammate
mkdir -p /lesson/expected
LAB=/home/learner/workspace/advanced-review
mkdir -p "$LAB/shared"
printf 'Review release settings\n' > "$LAB/review.txt"
printf 'Archived lesson data\n' > "$LAB/archive.txt"
chown -R learner:learner "$LAB"
chmod 755 "$LAB"
chmod 700 "$LAB/shared"
chmod 600 "$LAB/review.txt" "$LAB/archive.txt"
chattr +d "$LAB/archive.txt"
cp "$LAB/review.txt" "$LAB/archive.txt" /lesson/expected/
chmod -R go-rwx /lesson/expected
printf 'Work in ~/workspace/advanced-review.\n'
