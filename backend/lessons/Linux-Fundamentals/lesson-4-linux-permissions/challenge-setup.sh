#!/usr/bin/env bash
set -euo pipefail
getent group webteam >/dev/null || groupadd webteam
id deploy >/dev/null 2>&1 || useradd -r -s /usr/sbin/nologin deploy
usermod -aG webteam learner
mkdir -p /lesson/expected
LAB=/home/learner/workspace/permission-review
mkdir -p "$LAB/app"
printf 'port=8080\n' > "$LAB/service.conf"
printf '#!/bin/bash\necho ready\n' > "$LAB/app/run.sh"
printf 'Training secret\n' > "$LAB/app/secrets.env"
chown -R learner:learner "$LAB"
chmod 755 "$LAB/app"
chmod 644 "$LAB/service.conf" "$LAB/app/run.sh" "$LAB/app/secrets.env"
cp "$LAB/service.conf" /lesson/expected/
cp -r "$LAB/app" /lesson/expected/
chown -R root:root /lesson/expected
chmod -R go-w /lesson/expected
echo 'Ownership and Private Defaults exercises ready. See the challenge objectives.'
