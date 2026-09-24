#!/usr/bin/env bash
set -euo pipefail
LAB=/home/learner/workspace/review
SOURCE=/opt/reading-review
mkdir -p "$LAB" "$SOURCE/archive" "$SOURCE/not-a-file.txt" /lesson/expected
printf 'service=worker\nretries=3\nlogging=enabled\n' > "$SOURCE/expected.conf"
printf 'service=worker\nretries=1\nlogging=disabled\n' > "$LAB/service.conf"
printf 'INFO Started\nERROR Read failed\nerror Retry failed\nINFO Ready\n' > "$SOURCE/events.log"
printf 'Readme\n' > "$SOURCE/readme.txt"
printf 'Archived notes\n' > "$SOURCE/archive/notes.txt"
cp "$SOURCE/expected.conf" /lesson/expected/service.conf
grep -i error "$SOURCE/events.log" > /lesson/expected/errors.txt
find "$SOURCE" -type f -name '*.txt' | LC_ALL=C sort > /lesson/expected/text-files.txt
chown -R learner:learner "$LAB"
chown -R root:root "$SOURCE" /lesson/expected
chmod -R a+rX,go-w "$SOURCE" /lesson/expected
echo 'Edit and Inspect exercises ready. Check the challenge objectives.'
