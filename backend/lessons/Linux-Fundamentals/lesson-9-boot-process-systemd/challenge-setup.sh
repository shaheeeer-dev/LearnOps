#!/usr/bin/env bash
set -euo pipefail
export LC_ALL=C
root=/home/learner/workspace/system-root
mkdir -p "$root/etc/systemd/system" "$root/usr/lib/systemd/system" "$root/usr/bin" /lesson/expected
chmod 700 /lesson/expected
cp /usr/bin/sleep "$root/usr/bin/sleep"
# Minimal fixtures for offline verification, not an OS image or live manager.
for target in sysinit basic shutdown network multi-user graphical; do
  printf '[Unit]\nDescription=Offline %s target fixture\nDefaultDependencies=no\n' "$target" > "$root/usr/lib/systemd/system/$target.target"
done
cat > "$root/usr/lib/systemd/system/learnops-legacy.service" <<'UNIT'
[Unit]
Description=Offline learnops-legacy fixture
[Service]
Type=simple
User=learner
ExecStart=/usr/bin/sleep 60
Restart=no
[Install]
WantedBy=multi-user.target
UNIT
cat > "$root/usr/lib/systemd/system/learnops-debug.service" <<'UNIT'
[Unit]
Description=Offline learnops-debug fixture
[Service]
Type=simple
User=learner
ExecStart=/usr/bin/sleep 60
Restart=no
[Install]
WantedBy=multi-user.target
UNIT
cat > "$root/usr/lib/systemd/system/learnops-reporter.service" <<'UNIT'
[Unit]
Description=Offline learnops-reporter fixture
[Service]
Type=simple
User=learner
ExecStart=/usr/bin/sleep 60
Restart=no
[Install]
WantedBy=multi-user.target
UNIT
cat > "$root/usr/lib/systemd/system/learnops-keeper.service" <<'UNIT'
[Unit]
Description=Offline learnops-keeper fixture
[Service]
Type=simple
User=learner
ExecStart=/usr/bin/sleep 60
Restart=no
[Install]
WantedBy=multi-user.target
UNIT
cat > "$root/etc/systemd/system/learnops-collector.service" <<'UNIT'
[Unit]
Description=Repair this offline service
After=network.target
[Service]
Type=simple
User=root
ExecStart=/usr/bin/missing-worker 60
Restart=no
[Install]
WantedBy=graphical.target
UNIT
systemctl --root="$root" enable learnops-legacy.service learnops-keeper.service >/dev/null 2>&1
systemctl --root="$root" set-default graphical.target >/dev/null 2>&1
# Save immutable comparison data outside the learner-owned fixture.
(cd "$root" && find usr -type f -print0 | sort -z | xargs -0 sha256sum) > /lesson/expected/system-root.sha256
chown -R learner:learner /home/learner/workspace
printf '%s\n' 'Boot Process & Systemd — challenge lab' 'PID 1 here is a shell, not systemd. This lab changes offline unit files only.' 'Set ROOT="$HOME/workspace/system-root" and include --root="$ROOT" with every systemctl command.' 'Do not use sudo, --now, start, reboot, or isolate in this lab.' 'Keep supplied vendor units, targets, and the sleep executable unchanged.'
printf '%s\n' '1. Repair and enable learnops-collector.service in the offline root with Type=simple, User=learner, ExecStart=/usr/bin/sleep 3600, Restart=on-failure, After=network.target, and WantedBy=multi-user.target'
printf '%s\n' '2. Disable learnops-legacy.service and mask learnops-debug.service in the offline root while preserving their vendor units and keeping learnops-keeper.service enabled and unchanged'
printf '%s\n' '3. Create only learnops-reporter.service.d/override.conf under the offline root administrator unit directory, resetting ExecStart to /usr/bin/sleep 1200 and setting Restart=on-failure while preserving the supplied vendor unit'
printf '%s\n' '4. Set the offline root default target to multi-user.target'
