#!/usr/bin/env bash
set -euo pipefail
LAB=/home/learner/workspace
BASE=/opt/navigation-review
mkdir -p "$LAB" /lesson/expected "$BASE/etc" "$BASE/home/demo/.config" "$BASE/home/demo/Documents" "$BASE/var/log"
printf 'Practice fixture\n' > "$BASE/etc/service.conf"
printf 'Practice fixture\n' > "$BASE/etc/worker.conf"
printf 'Practice fixture\n' > "$BASE/home/demo/.session"
printf 'Practice fixture\n' > "$BASE/home/demo/readme.txt"
printf 'Practice fixture\n' > "$BASE/var/log/service.log"
chmod -R a+rX "$BASE"
export LC_ALL=C
ls -1 "$BASE/etc" | sort > /lesson/expected/challenge-configs.txt
ls -1A "$BASE/home/demo" | sort > /lesson/expected/challenge-home.txt
printf '%s\n' "$BASE/var/log" > /lesson/expected/challenge-location.txt
# Fixtures and expected results belong to root; answer files are not created.
chown -R root:root "$BASE" /lesson/expected
chmod -R go-w "$BASE" /lesson/expected
chown learner:learner "$LAB"
echo 'Filesystem navigation exercises ready. Save answers in ~/workspace. All tasks start incomplete.'
printf '%s\n' '1. List visible entries in /opt/navigation-review/etc, one per line, and save them to ~/workspace/challenge-configs.txt'
printf '%s\n' '2. List all entries in /opt/navigation-review/home/demo excluding . and .., one per line, and save them to ~/workspace/challenge-home.txt'
printf '%s\n' '3. Navigate from /opt/navigation-review/etc to ../var/log and save pwd output to ~/workspace/challenge-location.txt'
