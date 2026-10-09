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
printf '%s\n' '1. Create executable name.sh that accepts exactly one nonempty argument with stdout accepted and exit 0, otherwise stderr invalid name and exit 2'
printf '%s\n' '2. Create executable path.sh that classifies one path as link, directory, file, missing, or other in that priority with exit 0; wrong argument count gives stderr invalid arguments and exit 2'
printf '%s\n' '3. Create executable action.sh that maps exactly one start, stop, or status argument to starting, stopping, or checking with exit 0; otherwise stderr invalid action and exit 2'
printf '%s\n' '4. Create executable level.sh that accepts exactly one canonical decimal integer from 0 to 100 and prints low below 70, warning from 70 through 89, or high from 90 through 100; invalid input gives stderr invalid level and exit 2'
printf '%s\n' '5. Create executable health.sh that calls /opt/condition-practice/probe.sh with its one argument and reports stdout ready with exit 0 for success or stderr unavailable with exit 1 for any failure; wrong argument count gives stderr invalid arguments and exit 2'
