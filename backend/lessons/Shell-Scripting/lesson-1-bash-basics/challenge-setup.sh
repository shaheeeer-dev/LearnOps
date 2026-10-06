#!/usr/bin/env bash
set -euo pipefail
LAB=/home/learner/workspace
mkdir -p "$LAB"
cat > "$LAB/audit.sh" <<'SCRIPT'
#!/bin/missing-bash
# Repair the interpreter and missing quote.
printf '%s\n' "Audit complete
SCRIPT
chmod 644 "$LAB/audit.sh"
chown learner:learner "$LAB/audit.sh"
chown learner:learner "$LAB"
printf '%s\n' 'Bash & Your First Script — challenge lab'
printf '%s\n' 'Work in ~/workspace as learner without sudo. All tasks start incomplete.'
printf '%s\n' 'Create ordinary files with Unix line endings. Use #!/bin/bash as the first line.'
printf '%s\n' 'Scripts should only print the requested output and exit; do not prompt, write other files, or start background commands.'
printf '%s\n' 'Validation runs snapshots of your scripts as learner with bounded execution time. Save exit status separately in the terminal.'
printf '%s\n' '1. Create executable ~/workspace/ready.sh with #!/bin/bash and a separate comment; direct execution must print Maintenance ready and No changes made on separate lines with a final newline and exit 0'
printf '%s\n' '2. Repair the interpreter line and quoting in ~/workspace/audit.sh, using #!/bin/bash and executable permission so direct execution prints Audit complete followed by a newline and exits 0'
printf '%s\n' '3. Create executable ~/workspace/review.sh with #!/bin/bash that prints Review required followed by a newline and exits 3; save its exit status alone with a newline in ~/workspace/review-status.txt'
