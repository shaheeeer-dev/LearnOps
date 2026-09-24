#!/usr/bin/env bash
set -euo pipefail
LAB=/home/learner/workspace
BASE=/opt/linux-practice
mkdir -p "$LAB" /lesson/expected "$BASE/etc" "$BASE/home/demo/.config" "$BASE/home/demo/Documents" "$BASE/var/log"
printf 'Practice fixture\n' > "$BASE/etc/demo.conf"
printf 'Practice fixture\n' > "$BASE/home/demo/.profile"
printf 'Practice fixture\n' > "$BASE/home/demo/welcome.txt"
printf 'Practice fixture\n' > "$BASE/var/log/demo.log"
chmod -R a+rX "$BASE"
export LC_ALL=C
printf '%s\n' "$BASE/etc" > /lesson/expected/config-location.txt
printf '%s\n' "$BASE" > /lesson/expected/parent-location.txt
ls -1 "$BASE/home/demo" | sort > /lesson/expected/visible-list.txt
ls -1A "$BASE/home/demo" | sort > /lesson/expected/all-list.txt
printf '/home/learner\n' > /lesson/expected/home-location.txt
# Fixtures and expected results belong to root; answer files are not created.
chown -R root:root "$BASE" /lesson/expected
chmod -R go-w "$BASE" /lesson/expected
chown learner:learner "$LAB"
echo 'Filesystem navigation exercises ready. Save answers in ~/workspace. All tasks start incomplete.'
printf '%s\n' '1. Navigate to /opt/linux-practice/etc and save pwd output to ~/workspace/config-location.txt'
printf '%s\n' '2. From /opt/linux-practice/etc, move up one directory and save pwd output to ~/workspace/parent-location.txt'
printf '%s\n' '3. List the visible entries in /opt/linux-practice/home/demo, one per line, and save them to ~/workspace/visible-list.txt'
printf '%s\n' '4. List all entries in /opt/linux-practice/home/demo including hidden entries but excluding . and .., one per line, and save them to ~/workspace/all-list.txt'
printf '%s\n' '5. Return to your home directory and save pwd output to ~/workspace/home-location.txt'
