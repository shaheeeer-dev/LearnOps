#!/usr/bin/env bash
set -u
PASS=0
FAIL=0
file_mode() { [[ -f "$1" && ! -L "$1" && $(stat -c %a "$1") == "$2" ]]; }
dir_mode() { [[ -d "$1" && ! -L "$1" && $(stat -c %a "$1") == "$2" ]]; }
owner() { [[ $(stat -c '%U:%G' "$1") == "$2" ]]; }
contents() { cmp -s "$1" "$2"; }
original_tree() {
  [[ -d "$LAB/$1" && ! -L "$LAB/$1" ]] || return 1
  [[ -z $(find "$LAB/$1" -type l -print) ]] && diff -qr "/lesson/expected/$1" "$LAB/$1" >/dev/null 2>&1
}
mask_answer() {
  [[ -f "$LAB/mask.txt" && ! -L "$LAB/mask.txt" ]] || return 1
  local saved
  saved=$(cat "$LAB/mask.txt")
  [[ "$saved" == "$1" || "$saved" == "0$1" ]]
}
check() {
  local id="$1" description="$2"; shift 2
  if "$@"; then
    printf 'TASK:%s:%s:PASS:Correct\n' "$id" "$description"; PASS=$((PASS+1))
  else
    printf 'TASK:%s:%s:FAIL:Check the required owner, group, mode, file type, and preserved contents.\n' "$id" "$description"; FAIL=$((FAIL+1))
  fi
}
LAB=/home/learner/workspace/permissions-lab
script_answer() { file_mode "$LAB/script.sh" 740 && contents /lesson/expected/script.sh "$LAB/script.sh"; }
files_answer() {
  file_mode "$LAB/report.txt" 640 && file_mode "$LAB/secrets.env" 600 &&
  contents /lesson/expected/report.txt "$LAB/report.txt" && contents /lesson/expected/secrets.env "$LAB/secrets.env"
}
shared_answer() { dir_mode "$LAB/shared" 770 && owner "$LAB/shared" learner:webteam; }
release_answer() {
  original_tree release || return 1
  [[ -z $(find "$LAB/release" \( ! -user deploy -o ! -group webteam \) -print) ]]
}
web_answer() {
  original_tree webroot || return 1
  [[ -z $(find "$LAB/webroot" \( -type d ! -perm 750 -o -type f ! -perm 640 \) -print) ]]
}
defaults_answer() {
  mask_answer 027 && file_mode "$LAB/private.txt" 640 && [[ ! -s "$LAB/private.txt" ]] && dir_mode "$LAB/private-dir" 750
}
check T1 'Set ~/workspace/permissions-lab/script.sh to mode 740 while preserving its contents' script_answer
check T2 'Set ~/workspace/permissions-lab/report.txt to mode 640 and secrets.env to mode 600 while preserving their contents' files_answer
check T3 'Set ~/workspace/permissions-lab/shared to group webteam and mode 770, keeping learner as its owner' shared_answer
check T4 'Set the owner and group of ~/workspace/permissions-lab/release and all its existing contents to owner deploy and group webteam without deleting or altering any files' release_answer
check T5 'Set every directory in ~/workspace/permissions-lab/webroot to mode 750 and every regular file to mode 640 without deleting or altering any files' web_answer
check T6 'Set umask to 027 and save its numeric output to ~/workspace/permissions-lab/mask.txt, then create private.txt as an empty file with mode 640 and private-dir as a directory with mode 750 inside permissions-lab' defaults_answer
printf '\nResults: %s passed, %s failed\n' "$PASS" "$FAIL"
if (( FAIL == 0 )); then echo 'LAB_STATUS:COMPLETE'; exit 0; fi
echo 'LAB_STATUS:INCOMPLETE'
exit 1
