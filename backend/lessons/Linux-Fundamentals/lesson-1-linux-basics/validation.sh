#!/usr/bin/env bash
# Validate observable learner results, never the existence of setup fixtures.
set -u
export LC_ALL=C
PASS=0
FAIL=0
check_task() {
  local id="$1" description="$2" hint="$3"
  shift 3
  if "$@"; then
    printf 'TASK:%s:%s:PASS:Correct\n' "$id" "$description"
    PASS=$((PASS + 1))
  else
    printf 'TASK:%s:%s:FAIL:%s\n' "$id" "$description" "$hint"
    FAIL=$((FAIL + 1))
  fi
}
regular_file() { [[ -f "$1" && ! -L "$1" ]]; }
directory() { [[ -d "$1" && ! -L "$1" ]]; }

LAB=/home/learner/workspace
navigation_answer() {
  regular_file "$LAB/location.txt" && regular_file "$LAB/log-list.txt" &&
    diff -q <(printf '/var/log/demo\n') "$LAB/location.txt" >/dev/null &&
    diff -q /lesson/expected/log-list.txt <(sort "$LAB/log-list.txt") >/dev/null
}
project_directories() { directory "$LAB/project/src" && directory "$LAB/project/docs"; }
copied_notes() {
  regular_file "$LAB/project/src/notes.txt" && regular_file "$LAB/project/docs/notes.txt" &&
    diff -q <(printf 'Linux practice\n') "$LAB/project/src/notes.txt" >/dev/null &&
    cmp -s "$LAB/project/src/notes.txt" "$LAB/project/docs/notes.txt"
}
found_logs() {
  regular_file "$LAB/log-files.txt" &&
    diff -q /lesson/expected/log-files.txt <(sort "$LAB/log-files.txt") >/dev/null
}
error_lines() {
  regular_file "$LAB/error-lines.txt" &&
    diff -q /lesson/expected/error-lines.txt "$LAB/error-lines.txt" >/dev/null
}

check_task T1 'Navigate to /var/log/demo and save pwd output to ~/workspace/location.txt and ls -1 output to ~/workspace/log-list.txt' 'Save pwd and ls -1 output from /var/log/demo to the two named answer files.' navigation_answer
check_task T2 'Create both ~/workspace/project/src and ~/workspace/project/docs directories' 'Create both project/src and project/docs as directories.' project_directories
check_task T3 'Write Linux practice to ~/workspace/project/src/notes.txt and copy it to ~/workspace/project/docs/notes.txt' 'Both notes.txt files must contain the single line Linux practice.' copied_notes
check_task T4 'Find all regular .log files under /var/log/demo and save their absolute paths to ~/workspace/log-files.txt' 'Save every matching regular file path, including nested logs; exclude directories and non-log files.' found_logs
check_task T5 'Save all lines matching error, case-insensitively, from ~/workspace/practice/errors.log to ~/workspace/error-lines.txt' 'Save the complete matching lines in their original order; use grep -i.' error_lines

printf '\nResults: %s passed, %s failed\n' "$PASS" "$FAIL"
if (( FAIL == 0 )); then
  echo 'LAB_STATUS:COMPLETE'
  exit 0
fi
echo 'LAB_STATUS:INCOMPLETE'
exit 1
