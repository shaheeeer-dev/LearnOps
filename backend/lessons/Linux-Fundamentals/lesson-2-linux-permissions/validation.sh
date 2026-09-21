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

LAB=/home/learner/workspace/permissions-lab
owner_executable() {
  regular_file "$LAB/script.sh" || return 1
  local mode
  mode=$(stat -c %a "$LAB/script.sh") || return 1
  (( (8#$mode & 0100) != 0 ))
}
file_mode() { regular_file "$1" && [[ $(stat -c %a "$1") == "$2" ]]; }
directory_mode() { directory "$1" && [[ $(stat -c %a "$1") == "$2" ]]; }

check_task T1 'Make the owner execute bit active on ~/workspace/permissions-lab/script.sh' 'Add execute permission for the owner, for example chmod u+x script.sh.' owner_executable
check_task T2 'Set ~/workspace/permissions-lab/report.txt permissions to 640' 'Expected a regular report.txt file with mode 640.' file_mode "$LAB/report.txt" 640
check_task T3 'Set ~/workspace/permissions-lab/shared directory permissions to 770' 'Expected the shared directory with mode 770.' directory_mode "$LAB/shared" 770
check_task T4 'Set ~/workspace/permissions-lab/secrets.env permissions to 600' 'Expected a regular secrets.env file with mode 600.' file_mode "$LAB/secrets.env" 600
check_task T5 'Set ~/workspace/permissions-lab/webroot directory permissions to 755' 'Expected the webroot directory with mode 755.' directory_mode "$LAB/webroot" 755

printf '\nResults: %s passed, %s failed\n' "$PASS" "$FAIL"
if (( FAIL == 0 )); then
  echo 'LAB_STATUS:COMPLETE'
  exit 0
fi
echo 'LAB_STATUS:INCOMPLETE'
exit 1
