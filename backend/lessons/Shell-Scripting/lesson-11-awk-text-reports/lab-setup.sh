#!/usr/bin/env bash
set -euo pipefail
mkdir -p /home/learner/workspace /opt/awk-practice
chown learner:learner /home/learner/workspace
printf 'api\t8080\nworker\t0\nadmin\t\n' > /opt/awk-practice/mapping.tsv
cp /opt/awk-practice/mapping.tsv '/opt/awk-practice/mapping copy.tsv'
printf 'worker\nadmin\nmissing\napi\napi' > /opt/awk-practice/requests.txt
: > /opt/awk-practice/empty.tsv
printf 'api\tok\t20\nworker\tfail\t120\napi\tfail\t60\n' > /opt/awk-practice/events.tsv
cat > /opt/awk-practice/broken-lookup.sh <<'BROKEN'
#!/bin/bash
awk -F '\t' 'NR == FNR { value[$1]=$2; next } { print $1 "=" (value[$1] ? value[$1] : "UNKNOWN") }' "$1" "$2"
BROKEN
chmod 755 /opt/awk-practice/broken-lookup.sh
printf '%s\n' 'awk & Text Reports — Independent Practice'
printf '%s\n' 'Create ordinary executable Bash scripts in ~/workspace with #!/bin/bash and LF endings. Use awk for processing; Bash may check argument counts. Do not implement transformations with Python, sed, grep, sort, or shell loops. Wrong argument count produces no stdout, stderr invalid arguments followed by a newline, and exit 2 before reading input. Inputs are ASCII without NUL or CR and may have an unterminated final record. Every output record ends with a newline. Valid invocations exit 0 with empty stderr unless a task explicitly specifies invalid-record handling. Use the C locale, do not modify input files, prompt, or start background work. Inputs are bounded to 1000 records with numeric magnitudes at most 100000 unless testing invalid records.'
printf '%s\n' 'Read the lesson or challenge for full input grammars and report formats. No walkthrough is provided.'
printf '%s\n' '1. Create executable fields.sh that accepts no arguments and prints fields one and three of each three-field tab-separated stdin record with a tab between them, preserving empty fields'
printf '%s\n' '2. Create executable slow.sh that accepts no arguments and prints whole service-duration records whose numeric duration is at least 100, preserving their original text'
printf '%s\n' '3. Create executable stats.sh that accepts no arguments and prints count, sum, max, and average for integer stdin records using the exact four-line report format in the lesson'
printf '%s\n' '4. Create executable totals.sh that accepts no arguments and sums tab-separated service amounts, printing service and total separated by a tab in first-seen service order'
printf '%s\n' '5. Create executable annotate.sh that accepts no arguments and prefixes every stdin record with its one-based record number and default-whitespace field count, separated by tabs, preserving the original record text'
printf '%s\n' '6. Create executable labels.sh that accepts no arguments and uppercases each whole stdin record then replaces every literal space with an underscore while preserving tabs and other characters'
