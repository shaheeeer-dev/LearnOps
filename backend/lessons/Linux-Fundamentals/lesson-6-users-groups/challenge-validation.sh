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

staging_account() {
  [[ $(getent passwd staging | cut -d: -f6-7) == /home/staging:/bin/bash ]] &&
    directory /home/staging && [[ $(stat -c %U /home/staging) == staging ]]
}
ops_membership() {
  [[ $(id -gn staging 2>/dev/null) == ops ]] &&
    getent group auditors | cut -d: -f4 | tr ',' '\n' | grep -qx staging
}
restricted_sudo() {
  regular_file /etc/sudoers.d/staging || return 1
  [[ $(stat -c '%a %U %G' /etc/sudoers.d/staging) == '440 root root' ]] || return 1
  visudo -c >/dev/null 2>&1 || return 1
  # Check effective policy, not a filename or membership in the unrestricted sudo group.
  local rules
  rules=$(sudo -l -U staging 2>/dev/null | sed -n '/^[[:space:]]*(/p' | tr -d '[:blank:]')
  [[ "$rules" == '(root)NOPASSWD:/usr/bin/whoami' ]]
}
service_account() {
  local uid shell max_uid
  uid=$(id -u svcuser 2>/dev/null) || return 1
  shell=$(getent passwd svcuser | cut -d: -f7)
  max_uid=$(awk '$1 == "SYS_UID_MAX" {print $2; exit}' /etc/login.defs)
  max_uid=${max_uid:-999}
  (( uid > 0 && uid <= max_uid )) && [[ ! -e /home/svcuser && ! -L /home/svcuser ]] &&
    [[ "$shell" == /usr/sbin/nologin || "$shell" == /sbin/nologin || "$shell" == /bin/false ]]
}
challenge_account() { staging_account && ops_membership; }
challenge_password() {
  [[ $(passwd -S returning 2>/dev/null | awk '{print $2}') == P ]] &&
    [[ $(getent shadow returning | cut -d: -f5-6) == 60:10 ]] &&
    [[ -z $(getent shadow returning | cut -d: -f8) ]]
}
check_task C1 'Create staging with /home/staging owned by staging and /bin/bash as its shell and ops as its primary group and auditors as a supplementary group' "Requirements not yet met." challenge_account
check_task C2 'Create svcuser as a system user with a non-login shell and no /home/svcuser directory' "Requirements not yet met." service_account
check_task C3 'Allow staging to run only /usr/bin/whoami as root without a password using /etc/sudoers.d/staging' "Requirements not yet met." restricted_sudo
check_task C4 'Unlock returning and set its password maximum age to 60 days and warning to 10 days and remove its account expiration' "Requirements not yet met." challenge_password
printf '\nResults: %s passed, %s failed\n' "$PASS" "$FAIL"
if (( FAIL == 0 )); then
  echo 'CHALLENGE_STATUS:COMPLETE'
  exit 0
fi
echo 'CHALLENGE_STATUS:INCOMPLETE'
exit 1
