#!/usr/bin/env bash
set -u
export LC_ALL=C
PASS=0
FAIL=0
regular() { [[ -f "$1" && ! -L "$1" ]]; }
match() { regular "$LAB/$1" && cmp -s "/lesson/expected/$1" "$LAB/$1"; }
listing() { regular "$LAB/$1" && diff -q "/lesson/expected/$1" <(sort "$LAB/$1") >/dev/null 2>&1; }
check() {
  local id="$1" description="$2"; shift 2
  if "$@"; then
    printf 'TASK:%s:%s:PASS:Correct\n' "$id" "$description"; PASS=$((PASS+1))
  else
    printf 'TASK:%s:%s:FAIL:Check the required output, filename, and source contents.\n' "$id" "$description"; FAIL=$((FAIL+1))
  fi
}
LAB=/home/learner/workspace
first_last() { match first-lines.txt && match last-lines.txt; }
# Ignore optional header timestamps, but require the specified old/new paths and exact hunk.
unified_diff() {
  regular "$LAB/config.diff" || return 1
  diff -q <(sed '1,2s/\t.*//' /lesson/expected/config.diff) <(sed '1,2s/\t.*//' "$LAB/config.diff") >/dev/null 2>&1
}
check T1 'Save the first 3 lines of /opt/reading-reference/app.log to ~/workspace/first-lines.txt and the last 2 lines to ~/workspace/last-lines.txt' first_last
check T2 'Edit ~/workspace/app.conf so its only lines are mode=production, port=8080, and debug=false, in that order' match app.conf
check T3 'Find all regular .conf files under /opt/reading-reference and save their absolute paths to ~/workspace/config-files.txt' listing config-files.txt
check T4 'Save every line containing error, ignoring case, from /opt/reading-reference/app.log to ~/workspace/errors.txt in original order' match errors.txt
check T5 'Save the unified diff from /opt/reading-reference/old.conf to /opt/reading-reference/new.conf to ~/workspace/config.diff using diff -u' unified_diff
check T6 'Copy /opt/reading-reference/header.txt to ~/workspace/report.txt, then append the contents of /opt/reading-reference/footer.txt without replacing the header' match report.txt
check T7 'Use locate with /lesson/reading.db to find the indexed file named service.conf and save its absolute path to ~/workspace/indexed-file.txt' match indexed-file.txt
printf '\nResults: %s passed, %s failed\n' "$PASS" "$FAIL"
if (( FAIL == 0 )); then echo 'LAB_STATUS:COMPLETE'; exit 0; fi
echo 'LAB_STATUS:INCOMPLETE'
exit 1
