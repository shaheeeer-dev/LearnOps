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
LAB=/home/learner/workspace/review
check C1 'Edit ~/workspace/review/service.conf to match /opt/reading-review/expected.conf exactly' match service.conf
check C2 'Save all case-insensitive error lines from /opt/reading-review/events.log to ~/workspace/review/errors.txt in original order' match errors.txt
check C3 'Find all regular .txt files under /opt/reading-review and save their absolute paths to ~/workspace/review/text-files.txt' listing text-files.txt
printf '\nResults: %s passed, %s failed\n' "$PASS" "$FAIL"
if (( FAIL == 0 )); then echo 'CHALLENGE_STATUS:COMPLETE'; exit 0; fi
echo 'CHALLENGE_STATUS:INCOMPLETE'
exit 1
