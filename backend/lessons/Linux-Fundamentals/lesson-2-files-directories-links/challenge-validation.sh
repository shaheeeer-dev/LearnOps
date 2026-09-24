#!/usr/bin/env bash
set -u
PASS=0
FAIL=0
regular() { [[ -f "$1" && ! -L "$1" ]]; }
directory() { [[ -d "$1" && ! -L "$1" ]]; }
absent() { [[ ! -e "$1" && ! -L "$1" ]]; }
identity() { stat -c '%d:%i' "$1" 2>/dev/null; }
check() {
  local id="$1" description="$2" hint="$3"
  shift 3
  if "$@"; then
    printf 'TASK:%s:%s:PASS:Correct\n' "$id" "$description"
    PASS=$((PASS+1))
  else
    printf 'TASK:%s:%s:FAIL:%s\n' "$id" "$description" "$hint"
    FAIL=$((FAIL+1))
  fi
}
LAB=/home/learner/workspace/link-review
backup_answer() {
  regular "$LAB/backup.txt" && cmp -s /lesson/expected/source.txt "$LAB/backup.txt" &&
  [[ "$(identity "$LAB/backup.txt")" != "$(cat /lesson/expected/source-inode.txt)" ]]
}
archive_answer() {
  absent "$LAB/source.txt" && regular "$LAB/archive.txt" &&
  cmp -s /lesson/expected/source.txt "$LAB/archive.txt" &&
  [[ "$(identity "$LAB/archive.txt")" == "$(cat /lesson/expected/source-inode.txt)" ]]
}
symlink_answer() {
  [[ -L "$LAB/current.txt" && -f "$LAB/current.txt" ]] &&
  [[ "$(readlink "$LAB/current.txt")" == archive.txt ]] &&
  cmp -s /lesson/expected/source.txt "$LAB/current.txt"
}
check C1 'Copy ~/workspace/link-review/source.txt to ~/workspace/link-review/backup.txt as an independent regular file with unchanged contents' 'Check the required file type, contents, and link target.' backup_answer
check C2 'Create ~/workspace/link-review/archive.txt as a hard link to source.txt, then remove source.txt while keeping archive.txt unchanged' 'Check the required file type, contents, and link target.' archive_answer
check C3 'Replace ~/workspace/link-review/current.txt with a symbolic link whose target is archive.txt' 'Check the required file type, contents, and link target.' symlink_answer
printf '\nResults: %s passed, %s failed\n' "$PASS" "$FAIL"
if (( FAIL == 0 )); then echo 'CHALLENGE_STATUS:COMPLETE'; exit 0; fi
echo 'CHALLENGE_STATUS:INCOMPLETE'
exit 1
