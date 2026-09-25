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
LAB=/home/learner/workspace/permission-review
config_answer() { file_mode "$LAB/service.conf" 640 && owner "$LAB/service.conf" root:webteam && contents /lesson/expected/service.conf "$LAB/service.conf"; }
app_answer() {
  original_tree app && dir_mode "$LAB/app" 750 && file_mode "$LAB/app/run.sh" 750 && file_mode "$LAB/app/secrets.env" 600 &&
  [[ -z $(find "$LAB/app" \( ! -user deploy -o ! -group webteam \) -print) ]]
}
defaults_answer() { mask_answer 077 && file_mode "$LAB/notes.txt" 600 && [[ ! -s "$LAB/notes.txt" ]] && dir_mode "$LAB/notes" 700; }
check C1 'Set ~/workspace/permission-review/service.conf to owner root, group webteam, and mode 640 while preserving its contents' config_answer
check C2 'Set ~/workspace/permission-review/app and all its existing contents to owner deploy and group webteam, with mode 750 on the app directory and run.sh and mode 600 on secrets.env, preserving both files' app_answer
check C3 'Set umask to 077 and save its numeric output to ~/workspace/permission-review/mask.txt, then create an empty notes.txt with mode 600 and a notes directory with mode 700 inside permission-review' defaults_answer
printf '\nResults: %s passed, %s failed\n' "$PASS" "$FAIL"
if (( FAIL == 0 )); then echo 'CHALLENGE_STATUS:COMPLETE'; exit 0; fi
echo 'CHALLENGE_STATUS:INCOMPLETE'
exit 1
