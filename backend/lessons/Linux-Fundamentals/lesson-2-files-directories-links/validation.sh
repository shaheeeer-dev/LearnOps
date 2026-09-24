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
LAB=/home/learner/workspace
structure() {
  directory "$LAB/project/src" && directory "$LAB/project/docs" &&
  regular "$LAB/project/src/notes.txt" && [[ ! -s "$LAB/project/src/notes.txt" ]]
}
copy_answer() {
  regular "$LAB/project/docs/plan.txt" && regular "$LAB/reference/plan.txt" &&
  cmp -s /lesson/expected/plan.txt "$LAB/project/docs/plan.txt" &&
  [[ "$(identity "$LAB/project/docs/plan.txt")" != "$(identity "$LAB/reference/plan.txt")" ]]
}
move_answer() {
  absent "$LAB/inbox/draft.txt" && regular "$LAB/project/src/release.txt" &&
  cmp -s /lesson/expected/release.txt "$LAB/project/src/release.txt"
}
cleanup_answer() {
  absent "$LAB/cleanup/obsolete.txt" && absent "$LAB/cleanup/empty-dir" &&
  regular "$LAB/cleanup/keep.txt" && cmp -s /lesson/expected/keep.txt "$LAB/cleanup/keep.txt"
}
links_answer() {
  regular "$LAB/project/docs/plan.txt" && regular "$LAB/project/docs/plan-hard.txt" &&
  cmp -s /lesson/expected/plan.txt "$LAB/project/docs/plan.txt" &&
  [[ "$(identity "$LAB/project/docs/plan.txt")" == "$(identity "$LAB/project/docs/plan-hard.txt")" ]] &&
  [[ -L "$LAB/project/docs/plan-soft.txt" && -f "$LAB/project/docs/plan-soft.txt" ]] &&
  [[ "$(readlink "$LAB/project/docs/plan-soft.txt")" == plan.txt ]]
}
timestamp_answer() {
  regular "$LAB/project/src/release.txt" || return 1
  local times
  times=$(stat -c '%Y' "$LAB/project/src/release.txt") || return 1
  [[ "$times" == "$(awk '{print $2}' /lesson/expected/timestamps.txt)" ]] &&
  cmp -s /lesson/expected/release.txt "$LAB/project/src/release.txt"
}
check T1 'Create ~/workspace/project/src and ~/workspace/project/docs, and create an empty regular file at ~/workspace/project/src/notes.txt' 'Use mkdir -p for both directories and touch for the empty notes file.' structure
check T2 'Copy ~/workspace/reference/plan.txt to ~/workspace/project/docs/plan.txt as an independent regular file with unchanged contents' 'Use cp; a symbolic or hard link is not an independent copy.' copy_answer
check T3 'Move and rename ~/workspace/inbox/draft.txt to ~/workspace/project/src/release.txt with unchanged contents' 'Use mv so draft.txt is absent and release.txt retains its contents.' move_answer
check T4 'Remove ~/workspace/cleanup/obsolete.txt and the empty directory ~/workspace/cleanup/empty-dir, keeping ~/workspace/cleanup/keep.txt unchanged' 'Remove only obsolete.txt and empty-dir; preserve keep.txt.' cleanup_answer
check T5 'Create ~/workspace/project/docs/plan-hard.txt as a hard link to plan.txt and ~/workspace/project/docs/plan-soft.txt as a symbolic link with target plan.txt' 'Use ln for the hard link and ln -s with relative target plan.txt for the symbolic link.' links_answer
check T6 'Set the modification timestamp of ~/workspace/project/src/release.txt to match ~/workspace/reference/timestamp.txt without changing its contents' 'Use touch -r on release.txt with the supplied reference file.' timestamp_answer
printf '\nResults: %s passed, %s failed\n' "$PASS" "$FAIL"
if (( FAIL == 0 )); then echo 'LAB_STATUS:COMPLETE'; exit 0; fi
echo 'LAB_STATUS:INCOMPLETE'
exit 1
