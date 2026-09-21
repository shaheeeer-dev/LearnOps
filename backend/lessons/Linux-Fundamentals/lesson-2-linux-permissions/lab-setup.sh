#!/usr/bin/env bash
set -euo pipefail
LAB=/home/learner/workspace/permissions-lab
mkdir -p "$LAB/shared" "$LAB/webroot/html"
printf '#!/bin/bash\necho "Deployment ready"\n' > "$LAB/script.sh"
printf 'Confidential report\n' > "$LAB/report.txt"
printf 'Training secret, not a real credential\n' > "$LAB/secrets.env"
printf 'Shared notes\n' > "$LAB/shared/notes.txt"
printf '<h1>Training website</h1>\n' > "$LAB/webroot/html/index.html"
chown -R learner:learner "$LAB"
chmod 644 "$LAB/script.sh" "$LAB/secrets.env"
chmod 600 "$LAB/report.txt"
chmod 777 "$LAB/shared" "$LAB/webroot"
echo 'Permissions lab ready. All five targets need a change. Numeric and symbolic chmod are accepted.'
printf "%s\n" '1. Make the owner execute bit active on ~/workspace/permissions-lab/script.sh'
printf "%s\n" '2. Set ~/workspace/permissions-lab/report.txt permissions to 640'
printf "%s\n" '3. Set ~/workspace/permissions-lab/shared directory permissions to 770'
printf "%s\n" '4. Set ~/workspace/permissions-lab/secrets.env permissions to 600'
printf "%s\n" '5. Set ~/workspace/permissions-lab/webroot directory permissions to 755'
