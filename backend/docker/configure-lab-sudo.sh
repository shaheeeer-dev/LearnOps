#!/usr/bin/env bash
# Runs as root during setup; password comes from trusted lesson metadata.
set -euo pipefail
password=${1:?A lab password is required}
printf 'learner:%s\n' "$password" | chpasswd
printf '%s\n' 'learner ALL=(ALL) PASSWD: ALL' > /etc/sudoers.d/learner
chown root:root /etc/sudoers.d/learner
chmod 440 /etc/sudoers.d/learner
visudo -c >/dev/null
