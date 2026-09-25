#!/usr/bin/env bash
set -euo pipefail
getent group webteam >/dev/null || groupadd webteam
id deploy >/dev/null 2>&1 || useradd -r -s /usr/sbin/nologin deploy
usermod -aG webteam learner
mkdir -p /lesson/expected
LAB=/home/learner/workspace/permissions-lab
mkdir -p "$LAB/shared" "$LAB/release/config" "$LAB/webroot/html"
printf '#!/bin/bash\necho ready\n' > "$LAB/script.sh"
printf 'Internal report\n' > "$LAB/report.txt"
printf 'Training secret\n' > "$LAB/secrets.env"
printf 'Release notes\n' > "$LAB/release/notes.txt"
printf 'mode=production\n' > "$LAB/release/config/app.conf"
printf '<h1>Practice</h1>\n' > "$LAB/webroot/html/index.html"
printf 'Documentation\n' > "$LAB/webroot/readme.txt"
chown -R learner:learner "$LAB"
chmod 644 "$LAB/script.sh" "$LAB/secrets.env"
chmod 600 "$LAB/report.txt"
chmod 700 "$LAB/shared"
find "$LAB/release" "$LAB/webroot" -type d -exec chmod 700 {} +
find "$LAB/release" "$LAB/webroot" -type f -exec chmod 600 {} +
cp -r "$LAB/release" "$LAB/webroot" /lesson/expected/
cp "$LAB/script.sh" "$LAB/report.txt" "$LAB/secrets.env" /lesson/expected/
chown -R root:root /lesson/expected
chmod -R go-w /lesson/expected
echo 'Permissions and Ownership exercises ready. Users deploy and learner, and group webteam, are available.'
