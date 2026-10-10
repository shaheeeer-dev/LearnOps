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
printf '%s\n' '1. Create executable sum-args.sh that sums any number of canonical decimal arguments from 0 through 99 and prints the total, with no arguments producing 0; reject any invalid value without partial stdout'
printf '%s\n' '2. Create executable filter.sh that accepts no arguments, reads stdin records including a final unterminated fragment, skips empty records, stops before an exact STOP record, prints accepted records unchanged with a newline, and then prints count=N'
printf '%s\n' '3. Create executable grid.sh that accepts rows and columns each from 1 through 5 and prints rowxcolumn=product for every pair in row-major order, starting both indices at 1'
