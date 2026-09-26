#!/usr/bin/env bash
set -euo pipefail
getent group webteam >/dev/null || groupadd webteam
id reviewer >/dev/null 2>&1 || useradd -r -s /usr/sbin/nologin reviewer
id teammate >/dev/null 2>&1 || useradd -r -s /usr/sbin/nologin teammate
mkdir -p /lesson/expected
LAB=/home/learner/workspace/advanced-lab
mkdir -p "$LAB/drafts" "$LAB/team" "$LAB/dropbox"
printf 'Quarterly report\n' > "$LAB/report.txt"
printf 'Review this draft\n' > "$LAB/edit.txt"
printf 'Cached lesson data\n' > "$LAB/cache.txt"
printf 'Keep this shared file\n' > "$LAB/dropbox/teammate.txt"
cp /usr/bin/true "$LAB/tool"
chown -R learner:learner "$LAB"
chmod 755 "$LAB"
chmod 600 "$LAB/report.txt" "$LAB/edit.txt" "$LAB/cache.txt"
chmod 700 "$LAB/team" "$LAB/drafts"
setfacl -m u:reviewer:rw-,m::r-- "$LAB/edit.txt"
setfacl -m u:reviewer:r-x "$LAB/drafts"
chown root:root "$LAB/dropbox"
chmod 777 "$LAB/dropbox"
chown teammate:teammate "$LAB/dropbox/teammate.txt"
chmod 644 "$LAB/dropbox/teammate.txt"
chmod 4755 "$LAB/tool"
cp "$LAB/report.txt" "$LAB/edit.txt" "$LAB/cache.txt" "$LAB/tool" "$LAB/dropbox/teammate.txt" /lesson/expected/
chmod -R go-rwx /lesson/expected
printf 'Work in ~/workspace/advanced-lab. reviewer, teammate, and webteam are provided.\n'
