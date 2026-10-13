#!/usr/bin/env bash
set -euo pipefail
mkdir -p /home/learner/workspace /opt/text-practice/tree/sub /opt/text-practice/tree/folder.log /opt/text-practice/empty /opt/text-practice/other
chown learner:learner /home/learner/workspace
: > /opt/text-practice/tree/app.log
: > '/opt/text-practice/tree/job notes.log'
: > /opt/text-practice/tree/.hidden.log
: > /opt/text-practice/tree/sub/worker.log
: > /opt/text-practice/tree/$'line\nbreak.log'
: > /opt/text-practice/tree/readme.txt
: > /opt/text-practice/tree/UPPER.LOG
: > /opt/text-practice/other/external.log
ln -sfn app.log /opt/text-practice/tree/link.log
ln -sfn ../other /opt/text-practice/tree/linked-directory
printf '%s\n' 'api.v1 ready' 'apixv1 failed' > /opt/text-practice/events.txt
printf '%s\n' beta alpha beta '' 'web api' > '/opt/text-practice/left list.txt'
printf '%s' $'web api\nalpha\n\ngamma\nalpha' > '/opt/text-practice/right list.txt'
: > /opt/text-practice/empty.txt
printf '%s\n' 'Finding Files & Processing Text — Independent Practice'
printf '%s\n' 'Create ordinary executable Bash scripts in ~/workspace with #!/bin/bash and LF endings. Use Bash, find, grep, and coreutils rather than Python, sed, or awk. Wrong argument counts produce no stdout, stderr invalid arguments followed by a newline, and exit 2 before processing input. Valid paths are absolute, readable, and exist, and may contain spaces. Do not modify inputs, prompt, or start background work. Text input is ASCII without NUL bytes; final records may lack a newline. Unless explicitly stated otherwise, output records end with a newline, success exits 0, and stderr is empty. Set LC_ALL=C for deterministic ordering. Empty stdin normally produces no output. Follow each task exception below.'
printf '%s\n' 'Read the lesson and challenge contracts. No walkthrough is provided.'
printf '%s\n' '1. Create executable inventory.sh that accepts one absolute directory and prints files=N for all regular files beneath it without following symlinks, counting filenames containing newlines once'
printf '%s\n' '2. Create executable summary.sh that accepts no arguments and prints INFO=N, WARN=N, and ERROR=N counts for records beginning with the corresponding uppercase level and one literal space'
printf '%s\n' '3. Create executable common.sh that accepts two readable absolute filenames and prints distinct lines present in both files in C-locale lexical order'
