#!/usr/bin/env bash
set -euo pipefail
LAB=/home/learner/workspace
mkdir -p "$LAB"
cat > "$LAB/report.sh" <<'SCRIPT'
#!/bin/bash
# Repair the missing quote.
printf '%s\n' "Shell scripting
printf '%s\n' 'Practice complete'
SCRIPT
chmod 644 "$LAB/report.sh"
chown learner:learner "$LAB/report.sh"
cat > "$LAB/interpreter.sh" <<'SCRIPT'
#!/bin/missing-bash
# Keep this body unchanged.
printf '%s\n' 'Bash selected'
SCRIPT
chmod 644 "$LAB/interpreter.sh"
chown learner:learner "$LAB/interpreter.sh"
chown learner:learner "$LAB"
printf '%s\n' 'Bash & Your First Script — standard lab'
printf '%s\n' 'Work in ~/workspace as learner without sudo. All tasks start incomplete.'
printf '%s\n' 'Create ordinary files with Unix line endings. Use #!/bin/bash as the first line.'
printf '%s\n' 'Scripts should only print the requested output and exit; do not prompt, write other files, or start background commands.'
printf '%s\n' 'Validation runs snapshots of your scripts as learner with bounded execution time. Save exit status separately in the terminal.'
printf '%s\n' '1. Create ~/workspace/hello.sh with #!/bin/bash as its first line and a separate comment; bash hello.sh must print only Hello LearnOps! followed by a newline and exit 0'
printf '%s\n' '2. Make hello.sh executable by learner so ./hello.sh prints the same greeting and exits 0'
printf '%s\n' '3. Repair ~/workspace/report.sh so bash -n succeeds and bash report.sh prints Shell scripting and Practice complete on separate lines with a final newline and exits 0'
printf '%s\n' '4. Fix only the first line of ~/workspace/interpreter.sh to #!/bin/bash, preserve the supplied body, and make it executable so ./interpreter.sh prints Bash selected followed by a newline and exits 0'
printf '%s\n' '5. Create an executable ~/workspace/status.sh with #!/bin/bash that prints Check complete followed by a newline and exits 7; save its exit status alone with a newline in ~/workspace/status.txt'
