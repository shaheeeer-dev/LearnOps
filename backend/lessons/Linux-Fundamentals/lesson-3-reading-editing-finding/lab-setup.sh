#!/usr/bin/env bash
set -euo pipefail
LAB=/home/learner/workspace
SOURCE=/opt/reading-reference
mkdir -p "$LAB" "$SOURCE/nested" "$SOURCE/not-a-file.conf" /lesson/expected
printf 'INFO Starting\nERROR Connection failed\nINFO Retrying\nerror Retry failed\nError Timeout\nINFO Recovered\nINFO Ready\n' > "$SOURCE/app.log"
printf 'mode=development\nport=8080\ndebug=false\n' > "$SOURCE/old.conf"
printf 'mode=production\nport=8080\ndebug=false\n' > "$SOURCE/new.conf"
printf 'service=worker\n' > "$SOURCE/nested/service.conf"
printf 'Not a configuration file\n' > "$SOURCE/nested/readme.txt"
printf 'Report header\n' > "$SOURCE/header.txt"
printf 'Report footer\n' > "$SOURCE/footer.txt"
printf 'mode=development\nport=8080\ndebug=true\n' > "$LAB/app.conf"
head -n 3 "$SOURCE/app.log" > /lesson/expected/first-lines.txt
tail -n 2 "$SOURCE/app.log" > /lesson/expected/last-lines.txt
cp "$SOURCE/new.conf" /lesson/expected/app.conf
find "$SOURCE" -type f -name '*.conf' | LC_ALL=C sort > /lesson/expected/config-files.txt
grep -i error "$SOURCE/app.log" > /lesson/expected/errors.txt
# A diff result of 1 is success for this fixture; 2 must fail setup.
status=0
diff -u "$SOURCE/old.conf" "$SOURCE/new.conf" > /lesson/expected/config.diff || status=$?
[[ "$status" == 1 ]]
cat "$SOURCE/header.txt" "$SOURCE/footer.txt" > /lesson/expected/report.txt
updatedb -U "$SOURCE" -o /lesson/reading.db
chmod 644 /lesson/reading.db
printf '%s\n' "$SOURCE/nested/service.conf" > /lesson/expected/indexed-file.txt
chown learner:learner "$LAB" "$LAB/app.conf"
chown -R root:root "$SOURCE" /lesson/expected
chmod -R a+rX,go-w "$SOURCE" /lesson/expected
echo 'Reading, Editing & Finding Files exercises ready. Check the lab objectives.'
