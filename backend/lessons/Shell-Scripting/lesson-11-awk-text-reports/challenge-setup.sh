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
printf '%s\n' '1. Create executable checked.sh that accepts no arguments, validates every tab-separated service amount, and prints total=N only when the entire input is valid; an invalid record prints invalid record on stderr and exits 2 with no stdout'
printf '%s\n' '2. Create executable lookup.sh that accepts a mapping filename and a requests filename and prints key=value for each request, using UNKNOWN only for absent keys and supporting an empty mapping file'
printf '%s\n' '3. Create executable report.sh that accepts no arguments and prints per-service request count, failed count, and average duration in first-seen service order with tab-separated fields'
