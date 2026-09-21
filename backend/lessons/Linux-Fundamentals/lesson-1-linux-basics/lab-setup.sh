#!/usr/bin/env bash
set -euo pipefail
LAB=/home/learner/workspace
mkdir -p "$LAB/practice" /var/log/demo/archive /var/log/demo/not-a-file.log
cat > "$LAB/practice/errors.log" <<'EOF'
2026-07-16 10:00:01 INFO Application started
2026-07-16 10:01:15 ERROR Database connection failed
2026-07-16 10:01:20 error Retrying database connection
2026-07-16 10:01:25 WARNING Slow response detected
2026-07-16 10:01:30 Error User authentication failed
2026-07-16 10:01:35 INFO Service restarted
2026-07-16 10:02:00 DEBUG Loading configuration
2026-07-16 10:02:05 ERROR Disk usage exceeded threshold
EOF
printf 'Application started\n' > /var/log/demo/application.log
printf 'Access log\n' > /var/log/demo/nginx.log
printf 'Archived event\n' > /var/log/demo/archive/old.log
printf 'This is not a log file\n' > /var/log/demo/README.txt
chmod 755 /var/log/demo /var/log/demo/archive /var/log/demo/not-a-file.log
chmod 644 /var/log/demo/application.log /var/log/demo/nginx.log /var/log/demo/archive/old.log /var/log/demo/README.txt
# Snapshot expected output before learners edit anything. Do not create answer files.
mkdir -p /lesson/expected
LC_ALL=C ls -1 /var/log/demo | LC_ALL=C sort > /lesson/expected/log-list.txt
find /var/log/demo -type f -name '*.log' | LC_ALL=C sort > /lesson/expected/log-files.txt
grep -i error "$LAB/practice/errors.log" > /lesson/expected/error-lines.txt
chown -R learner:learner "$LAB"
echo 'Linux Basics lab ready. Save command output with >. Answer files do not exist yet.'
printf "%s\n" '1. Navigate to /var/log/demo and save pwd output to ~/workspace/location.txt and ls -1 output to ~/workspace/log-list.txt'
printf "%s\n" '2. Create both ~/workspace/project/src and ~/workspace/project/docs directories'
printf "%s\n" '3. Write Linux practice to ~/workspace/project/src/notes.txt and copy it to ~/workspace/project/docs/notes.txt'
printf "%s\n" '4. Find all regular .log files under /var/log/demo and save their absolute paths to ~/workspace/log-files.txt'
printf "%s\n" '5. Save all lines matching error, case-insensitively, from ~/workspace/practice/errors.log to ~/workspace/error-lines.txt'
