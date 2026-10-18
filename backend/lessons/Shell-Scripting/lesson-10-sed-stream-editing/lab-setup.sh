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
printf '%s\n' '1. Create executable upgrade.sh that accepts no arguments and replaces every literal HTTP scheme occurrence with the HTTPS scheme in stdin without changing other text'
printf '%s\n' '2. Create executable errors.sh that accepts no arguments and prints only stdin records beginning with ERROR followed by a literal space, exactly once each'
printf '%s\n' '3. Create executable clean.sh that accepts no arguments and removes blank or space-and-tab-only records and records whose first nonblank character is # while preserving every other record unchanged'
printf '%s\n' '4. Create executable ports.sh that accepts no arguments and converts valid whole service-and-port records separated by a colon into service=digits while discarding all other records and preserving leading zeros'
printf '%s\n' '5. Create executable section.sh that accepts no arguments and prints the contents of each exact BEGIN-to-END range, excluding exact marker records and ignoring records outside the ranges'
printf '%s\n' '6. Create executable redact.sh that accepts no arguments and replaces every token= followed by one or more non-whitespace characters with token=[REDACTED], leaving empty token= values unchanged'
