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

deploy_account() {
  [[ $(getent passwd deploy | cut -d: -f6-7) == /home/deploy:/bin/bash ]] &&
    directory /home/deploy && [[ $(stat -c %U /home/deploy) == deploy ]]
}
webteam_membership() {
  getent group webteam >/dev/null && id -nG deploy 2>/dev/null | tr ' ' '\n' | grep -qx webteam
}
restricted_sudo() {
  regular_file /etc/sudoers.d/deploy || return 1
  [[ $(stat -c '%a %U %G' /etc/sudoers.d/deploy) == '440 root root' ]] || return 1
  visudo -c >/dev/null 2>&1 || return 1
  # Check effective policy, not a filename or membership in the unrestricted sudo group.
  local rules
  rules=$(sudo -l -U deploy 2>/dev/null | sed -n '/^[[:space:]]*(/p' | tr -d '[:blank:]')
  [[ "$rules" == '(root)NOPASSWD:/usr/bin/whoami' ]]
}
service_account() {
  local uid shell max_uid
  uid=$(id -u appuser 2>/dev/null) || return 1
  shell=$(getent passwd appuser | cut -d: -f7)
  max_uid=$(awk '$1 == "SYS_UID_MAX" {print $2; exit}' /etc/login.defs)
  max_uid=${max_uid:-999}
  (( uid > 0 && uid <= max_uid )) &&
    [[ "$shell" == /usr/sbin/nologin || "$shell" == /sbin/nologin || "$shell" == /bin/false ]]
}
password_states() {
  [[ $(passwd -S contractor 2>/dev/null | awk '{print $2}') == L ]] &&
    [[ $(passwd -S returning 2>/dev/null | awk '{print $2}') == P ]]
}

check_task T1 'Create deploy with /home/deploy owned by deploy and /bin/bash as its login shell' 'Create deploy with useradd -m -s /bin/bash deploy.' deploy_account
check_task T2 'Create webteam and add deploy as a member' 'Create webteam and use usermod -aG webteam deploy.' webteam_membership
check_task T3 'Allow deploy to run only /usr/bin/whoami as root without a password using /etc/sudoers.d/deploy' 'Use visudo to allow only /usr/bin/whoami as root without a password. File must be root-owned with mode 440; full sudo does not pass.' restricted_sudo
check_task T4 'Create appuser as a system user with a non-login shell' 'Use useradd -r with /usr/sbin/nologin (or /bin/false).' service_account
check_task T5 'Lock the contractor password and unlock the returning password' 'Use sudo usermod -L contractor and sudo usermod -U returning.' password_states

printf '\nResults: %s passed, %s failed\n' "$PASS" "$FAIL"
if (( FAIL == 0 )); then
  echo 'LAB_STATUS:COMPLETE'
  exit 0
fi
echo 'LAB_STATUS:INCOMPLETE'
exit 1
