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
check_task T1 'Navigate to /opt/linux-practice/etc and save pwd output to ~/workspace/config-location.txt' 'config-location.txt' path
check_task T2 'From /opt/linux-practice/etc, move up one directory and save pwd output to ~/workspace/parent-location.txt' 'parent-location.txt' path
check_task T3 'List the visible entries in /opt/linux-practice/home/demo, one per line, and save them to ~/workspace/visible-list.txt' 'visible-list.txt' listing
check_task T4 'List all entries in /opt/linux-practice/home/demo including hidden entries but excluding . and .., one per line, and save them to ~/workspace/all-list.txt' 'all-list.txt' listing
check_task T5 'Return to your home directory and save pwd output to ~/workspace/home-location.txt' 'home-location.txt' path
printf '\nResults: %s passed, %s failed\n' "$PASS" "$FAIL"
if (( FAIL == 0 )); then echo 'LAB_STATUS:COMPLETE'; exit 0; fi
echo 'LAB_STATUS:INCOMPLETE'
exit 1
