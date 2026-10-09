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
printf '%s\n' '1. Create executable arguments.sh that prints argument count, first argument, and second argument on separate lines, using missing only for absent positions'
printf '%s\n' '2. Create executable forward.sh that forwards all arguments unchanged to /opt/io-practice/show-args.sh and prints only its output'
printf '%s\n' '3. Create executable line.sh that reads one complete line preserving whitespace and backslashes and prints it, or exits 1 with no output for EOF or an unterminated line'
printf '%s\n' '4. Create executable streams.sh that prints its one argument to stdout and delivery complete to stderr, each with a newline, and exits zero'
printf '%s\n' '5. Create executable file.sh that copies the readable file given as its first argument exactly to stdout'
