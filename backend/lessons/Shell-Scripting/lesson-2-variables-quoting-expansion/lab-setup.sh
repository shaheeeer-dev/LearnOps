#!/usr/bin/env bash
set -euo pipefail
mkdir -p /home/learner/workspace /opt/shell-practice/'project notes'
chown learner:learner /home/learner/workspace
cat > /opt/shell-practice/show-release.sh <<'CHILD'
#!/bin/bash
printf 'release=%s\n' "$RELEASE_LABEL"
CHILD
cat > /opt/shell-practice/broken-label.sh <<'BROKEN'
#!/bin/bash
printf '%s\n' $SERVICE
BROKEN
chmod 755 /opt/shell-practice/show-release.sh /opt/shell-practice/broken-label.sh
touch /opt/shell-practice/alpha.log /opt/shell-practice/beta.log
printf '%s\n' 'Variables, Quoting & Expansion — Independent Practice'
printf '%s\n' 'Create scripts in ~/workspace. No solution scripts are provided.'
printf '%s\n' 'Use #!/bin/bash, executable permission, LF endings, exact output with final newlines, and exit zero.'
printf '%s\n' 'Inputs arrive through the environment. Preserve spaces, empty strings, percent signs, and wildcard characters.'
printf '%s\n' 'No prompts, directory changes, file modifications, or background work. The helper is at /opt/shell-practice/show-release.sh.'
printf '%s\n' '1. Create executable label.sh that reads SERVICE and prints its value followed by _ready as one line'
printf '%s\n' '2. Create executable quote.sh that prints literal $SERVICE on the first line and the value of SERVICE on the second'
printf '%s\n' '3. Create executable region.sh that prints REGION or local when REGION is unset or empty'
printf '%s\n' '4. Create executable release.sh that exports RELEASE_LABEL from RELEASE_INPUT and runs /opt/shell-practice/show-release.sh with only the child output'
printf '%s\n' '5. Create executable location.sh that captures the current directory using command substitution and prints it followed by /reports archive as one line'
