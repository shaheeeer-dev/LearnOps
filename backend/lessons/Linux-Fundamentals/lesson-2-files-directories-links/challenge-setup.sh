#!/usr/bin/env bash
set -euo pipefail
LAB=/home/learner/workspace/link-review
mkdir -p "$LAB" /lesson/expected
printf 'Keep this release data intact.\n' > "$LAB/source.txt"
ln -s source.txt "$LAB/current.txt"
cp "$LAB/source.txt" /lesson/expected/source.txt
stat -c '%d:%i' "$LAB/source.txt" > /lesson/expected/source-inode.txt
chown -R learner:learner "$LAB"
chown -R root:root /lesson/expected
chmod -R go-w /lesson/expected
echo 'Copies and Links exercises ready. Complete the objectives in order.'
