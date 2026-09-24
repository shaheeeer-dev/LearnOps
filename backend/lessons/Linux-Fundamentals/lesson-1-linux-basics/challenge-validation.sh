#!/usr/bin/env bash
set -u
export LC_ALL=C
LAB=/home/learner/workspace
PASS=0
FAIL=0
matches() {
  local name="$1" kind="$2"
  [[ -f "$LAB/$name" && ! -L "$LAB/$name" && -f "/lesson/expected/$name" ]] || return 1
  if [[ "$kind" == listing ]]; then
    diff -q "/lesson/expected/$name" <(sort "$LAB/$name") >/dev/null 2>&1
  else
    cmp -s "/lesson/expected/$name" "$LAB/$name"
  fi
}
check_task() {
  local id="$1" description="$2" name="$3" kind="$4"
  if matches "$name" "$kind"; then
    printf 'TASK:%s:%s:PASS:Correct\n' "$id" "$description"
    PASS=$((PASS + 1))
  else
    printf 'TASK:%s:%s:FAIL:Save the exact command result to ~/workspace/%s and try again.\n' "$id" "$description" "$name"
    FAIL=$((FAIL + 1))
  fi
}
check_task C1 'List visible entries in /opt/navigation-review/etc, one per line, and save them to ~/workspace/challenge-configs.txt' 'challenge-configs.txt' listing
check_task C2 'List all entries in /opt/navigation-review/home/demo excluding . and .., one per line, and save them to ~/workspace/challenge-home.txt' 'challenge-home.txt' listing
check_task C3 'Navigate from /opt/navigation-review/etc to ../var/log and save pwd output to ~/workspace/challenge-location.txt' 'challenge-location.txt' path
printf '\nResults: %s passed, %s failed\n' "$PASS" "$FAIL"
if (( FAIL == 0 )); then echo 'CHALLENGE_STATUS:COMPLETE'; exit 0; fi
echo 'CHALLENGE_STATUS:INCOMPLETE'
exit 1
