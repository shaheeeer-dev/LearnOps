#!/usr/bin/env bash
set -euo pipefail
mkdir -p /home/learner/workspace /opt/sed-practice
chown learner:learner /home/learner/workspace
printf '%s\n' '# deployment' 'DEST=old' 'MODE=production' > /opt/sed-practice/config.txt
printf '%s\n' 'INFO ready' 'ERROR unavailable' 'WARN retry' > /opt/sed-practice/events.txt
cat > /opt/sed-practice/broken-destination.sh <<'BROKEN'
#!/bin/bash
value='https://example.invalid/?a=1&b=2'
sed "s|^DEST=.*$|DEST=$value|" /opt/sed-practice/config.txt
BROKEN
chmod 755 /opt/sed-practice/broken-destination.sh
printf '%s\n' 'sed & Stream Editing — Independent Practice'
printf '%s\n' 'Create ordinary executable Bash scripts in ~/workspace with #!/bin/bash and LF endings. Use sed for text transformation; Bash may validate arguments and escape a replacement value. Do not use Python, awk, grep, sort, or uniq to implement the transformations. Wrong argument count must produce no stdout, stderr invalid arguments followed by a newline, and exit 2 before reading stdin. Inputs are ASCII without NUL or CR. Records in the graded exercises are newline-terminated; empty stdin is valid. For valid arguments, exit 0 and leave stderr empty even if no records are selected. Preserve input order. Do not modify files, prompt, or start background jobs. Assessment runs GNU sed in the C locale.'
printf '%s\n' 'See the lesson or challenge for complete grammars and examples. No walkthrough is provided.'
printf '%s\n' '1. Create executable normalize.sh that accepts no arguments and normalizes valid uppercase-key assignments into KEY=value while discarding all invalid records, comments, and blanks'
printf '%s\n' '2. Create executable setdest.sh that accepts one literal value and replaces every whole record beginning with DEST= by DEST= followed by that value, preserving all other records and treating replacement metacharacters literally'
printf '%s\n' '3. Create executable adjacent.sh that accepts no arguments and collapses each consecutive run of identical records into one record without sorting or removing nonadjacent duplicates'
