#!/usr/bin/env bash
set -euo pipefail
mkdir -p /etc/sudoers.d
groupadd auditors
useradd -m -s /bin/bash returning
printf 'returning:TrainingOnly-42!\n' | chpasswd
usermod -L returning
chage -M 99999 -W 0 -E 2000-01-01 returning
echo 'Users, Groups & Sudo challenge ready. Use the displayed sudo password.'
echo 'auditors exists; create ops, staging, and svcuser. returning starts locked and expired.'
printf '%s\n' '1. Create staging with /home/staging owned by staging and /bin/bash as its shell and ops as its primary group and auditors as a supplementary group'
printf '%s\n' '2. Create svcuser as a system user with a non-login shell and no /home/svcuser directory'
printf '%s\n' '3. Allow staging to run only /usr/bin/whoami as root without a password using /etc/sudoers.d/staging'
printf '%s\n' '4. Unlock returning and set its password maximum age to 60 days and warning to 10 days and remove its account expiration'
