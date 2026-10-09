#!/usr/bin/env bash
set -euo pipefail
mkdir -p /home/learner/workspace /opt/io-practice
chown learner:learner /home/learner/workspace
cat > /opt/io-practice/show-args.sh <<'HELPER'
#!/bin/bash
printf 'argc=%s\n' "$#"
if [ "$#" -gt 0 ]; then
    printf '<%s>\n' "$@"
fi
HELPER
cat > /opt/io-practice/broken-forward.sh <<'BROKEN'
#!/bin/bash
/opt/io-practice/show-args.sh $@
BROKEN
chmod 755 /opt/io-practice/*.sh
printf %s 'first line
second line
' > /opt/io-practice/message.txt
printf '%s\n' '  edge spaces  ' 'path\to\file' > '/opt/io-practice/file with spaces.txt'
printf %s 'last fragment' > /opt/io-practice/no-newline.txt
printf %s '' > /opt/io-practice/empty.txt
printf %s 'draft
' > /opt/io-practice/-draft.txt
printf %s 'alpha
' > /opt/io-practice/alpha.log
printf %s 'beta
' > /opt/io-practice/beta.log
printf '%s\n' 'Input, Output & Script Arguments — Independent Practice'
printf '%s\n' 'Create executable scripts in ~/workspace with #!/bin/bash and LF endings. No walkthrough is provided.'
printf '%s\n' 'Use exact stdout, stderr, and exit status. Do not prompt, modify files, or start background processes.'
printf '%s\n' '1. Create executable dispatch.sh that writes its first argument to stderr and forwards the remaining arguments unchanged to /opt/io-practice/show-args.sh on stdout; at least one argument is supplied'
printf '%s\n' '2. Create executable record.sh that reads two complete lines preserving whitespace and backslashes and prints them only after both reads succeed; incomplete input must produce no output and exit 1'
printf '%s\n' '3. Create executable report.sh that copies the readable file given as its first argument exactly to stdout and writes report complete with a newline to stderr'
