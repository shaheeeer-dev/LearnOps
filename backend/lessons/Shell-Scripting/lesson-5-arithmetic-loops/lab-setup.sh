#!/usr/bin/env bash
set -euo pipefail
mkdir -p /home/learner/workspace /opt/loop-practice
chown learner:learner /home/learner/workspace
printf 'one\n\nlast' > /opt/loop-practice/records.txt
printf '%s\n' '  padded  ' 'path\to\file' > /opt/loop-practice/spaces.txt
: > /opt/loop-practice/empty.txt
cat > /opt/loop-practice/probe.sh <<'PROBE'
#!/bin/bash
(( $1 >= $2 ))
PROBE
cat > /opt/loop-practice/broken-count.sh <<'BROKEN'
#!/bin/bash
count=0
cat /opt/loop-practice/records.txt | while IFS= read -r line; do
    count=$((count + 1))
done
printf '%s\n' "$count"
BROKEN
chmod 755 /opt/loop-practice/*.sh
printf '%s\n' 'Arithmetic & Loops — Independent Practice'
printf '%s\n' 'Use executable ordinary scripts in ~/workspace with #!/bin/bash and LF endings. No walkthrough is provided.'
printf '%s\n' 'Use Bash loops and arithmetic. Invalid numeric input or argument count means no stdout, stderr invalid input with a newline, and exit 2. Validate before output.'
printf '%s\n' 'Canonical decimal excludes signs, whitespace, expressions, and leading zeros except 0. No prompts, file changes, or background work.'
printf '%s\n' '1. Create executable calculate.sh that accepts numerator 0 through 99 and divisor 1 through 99 and prints their sum, integer quotient, and remainder on separate lines'
printf '%s\n' '2. Create executable enumerate.sh that prints each argument as index=<value> on its own line with one-based numbering and preserves empty arguments and spaces; zero arguments produces no output'
printf '%s\n' '3. Create executable total.sh that accepts N from 0 through 20 and prints the sum of integers from 1 through N, with zero producing 0'
printf '%s\n' '4. Create executable countdown.sh that accepts N from 0 through 10 and prints each integer from N down through 0 followed by done'
printf '%s\n' '5. Create executable records.sh that accepts no arguments and prints the stdin record count including blank lines and a nonempty final fragment without a newline'
printf '%s\n' '6. Create executable retry.sh that accepts limit 1 through 5 and threshold 1 through 6, prints attempt=N before each probe from attempt 1, stops at success with stdout ready and exit 0, or exhausts the limit with stderr exhausted and exit 1'
