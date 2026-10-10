#!/usr/bin/env bash
set -euo pipefail
mkdir -p /home/learner/workspace '/opt/function-practice/other directory'
chown learner:learner /home/learner/workspace
cat > /opt/function-practice/leaky-helper.sh <<'LIBRARY'
#!/bin/bash
leaky_preview() {
    label=$1
    printf '%s\n' "$label"
}
LIBRARY
chmod 644 /opt/function-practice/leaky-helper.sh
printf '%s\n' 'Functions & Script Organization — Independent Practice'
printf '%s\n' 'Create ordinary readable files with #!/bin/bash and LF endings in ~/workspace. The application needs execute permission; the library does not.'
printf '%s\n' 'Sourcing must be quiet and leave the caller running. Preserve caller label and current directory. No prompts, file changes, or background work.'
printf '%s\n' 'All requested output lines end with a newline; leave the other stream empty. Read the lesson and challenge contract for exact errors and dispatch behavior.'
printf '%s\n' '1. Define render_row in report-lib.sh to accept a nonempty key and any value and print KEY=VALUE with status 0; invalid argument count or empty key prints invalid row on stderr and returns 2'
printf '%s\n' '2. Define quiet valid_level in report-lib.sh to return 0 for one canonical decimal integer from 0 through 100 and 1 for all other input'
printf '%s\n' '3. Create executable report.sh with main and a direct-execution guard, load sibling report-lib.sh inside main, accept name and level, validate both, and use render_row to print name=NAME then level=LEVEL; follow the specified errors and validation order'
