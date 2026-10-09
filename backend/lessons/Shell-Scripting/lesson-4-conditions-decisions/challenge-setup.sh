#!/usr/bin/env bash
set -euo pipefail
mkdir -p /home/learner/workspace /opt/condition-practice/directory
chown learner:learner /home/learner/workspace
printf '%s\n' 'configuration' > '/opt/condition-practice/config file'
: > /opt/condition-practice/empty
printf '%s\n' 'private' > /opt/condition-practice/unreadable
chmod 000 /opt/condition-practice/unreadable
ln -s 'config file' /opt/condition-practice/link
ln -s absent /opt/condition-practice/broken
mkfifo /opt/condition-practice/pipe
cat > /opt/condition-practice/probe.sh <<'PROBE'
#!/bin/bash
case "${1-}" in
    ready) exit 0 ;;
    degraded) exit 1 ;;
    *) exit 2 ;;
esac
PROBE
chmod 755 /opt/condition-practice/probe.sh
printf '%s\n' 'Conditions & Decision Making — Independent Practice'
printf '%s\n' 'Use executable ordinary scripts in ~/workspace with #!/bin/bash and LF endings. Output exact lines, stderr, and statuses. No walkthrough is provided.'
printf '%s\n' 'No prompts or file changes. See the lesson for complete decimal and path requirements.'
printf '%s\n' '1. Create executable gate.sh that accepts exactly two arguments and prints allow with exit 0 only when the role is admin or operator and the state is enabled; other values give stderr deny and exit 1, while wrong count gives stderr invalid arguments and exit 2'
printf '%s\n' '2. Create executable inspect.sh that accepts one path and prints usable with exit 0 only for a readable nonempty regular file, following symlinks; otherwise stderr rejected and exit 1, while wrong count gives stderr invalid arguments and exit 2'
printf '%s\n' '3. Create executable route.sh that accepts one filename and prints log for a .log suffix, config for a .conf suffix, or other otherwise, with exit 0 and case-sensitive matching; wrong count gives stderr invalid arguments and exit 2'
