#!/usr/bin/env bash
set -euo pipefail
mkdir -p /etc/sudoers.d
# deploy, webteam and appuser are deliberately NOT created by setup.
# Two seeded accounts make both lock and unlock actions independently observable.
useradd -m -s /bin/bash contractor
useradd -m -s /bin/bash returning
printf 'contractor:TrainingOnly-42!\nreturning:TrainingOnly-42!\n' | chpasswd
usermod -L returning
echo 'Users & Groups lab ready. Use sudo for account administration.'
echo 'contractor starts unlocked; returning starts locked. Leave them in the opposite states.'
printf "%s\n" '1. Create deploy with /home/deploy owned by deploy and /bin/bash as its login shell'
printf "%s\n" '2. Create webteam and add deploy as a member'
printf "%s\n" '3. Allow deploy to run only /usr/bin/whoami as root without a password using /etc/sudoers.d/deploy'
printf "%s\n" '4. Create appuser as a system user with a non-login shell'
printf "%s\n" '5. Lock the contractor password and unlock the returning password'
