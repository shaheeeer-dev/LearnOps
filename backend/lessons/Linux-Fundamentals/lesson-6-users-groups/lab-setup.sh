#!/usr/bin/env bash
set -euo pipefail
mkdir -p /etc/sudoers.d /lesson/expected
groupadd reviewers
groupadd legacyops
getent group legacyops | cut -d: -f3 > /lesson/expected/ops-gid
printf 'Team ownership record\n' > /opt/team-record.txt
chown root:legacyops /opt/team-record.txt
cp /opt/team-record.txt /lesson/expected/team-record.txt
groupadd retiredteam
useradd -m -g retiredteam -s /bin/bash retired
printf 'Retain this handover after account removal.\n' > /home/retired/handover.txt
chown retired:retiredteam /home/retired/handover.txt
cp /home/retired/handover.txt /lesson/expected/handover.txt
useradd -m -s /bin/bash contractor
useradd -m -s /bin/bash returning
printf 'contractor:TrainingOnly-42!\nreturning:TrainingOnly-42!\n' | chpasswd
usermod -L returning
chage -M 99999 -W 0 -E 2000-01-01 returning
echo 'Users, Groups & Sudo lab ready. Use sudo for administrative commands.'
echo 'reviewers, legacyops, retiredteam, retired, contractor, and returning are provided.'
echo 'contractor has a usable password; returning has a locked password and expired account.'
printf '%s\n' '1. Create deploy with /home/deploy owned by deploy and /bin/bash as its login shell'
printf '%s\n' '2. Create webteam as the primary group of deploy and add deploy to the existing reviewers supplementary group'
printf '%s\n' '3. Allow deploy to run only /usr/bin/whoami as root without a password using /etc/sudoers.d/deploy'
printf '%s\n' '4. Create appuser as a system user with a non-login shell and no /home/appuser directory'
printf '%s\n' '5. Lock the contractor password and unlock the returning password'
printf '%s\n' '6. Set returning password maximum age to 90 days and warning to 7 days and remove its account expiration'
printf '%s\n' '7. Rename legacyops to ops while preserving its GID and the group ownership of /opt/team-record.txt'
printf '%s\n' '8. Delete retired and the retiredteam group while preserving /home/retired and its handover.txt contents'
