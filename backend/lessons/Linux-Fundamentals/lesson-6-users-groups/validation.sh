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
  [[ $(id -gn deploy 2>/dev/null) == webteam ]] &&
    getent group reviewers | cut -d: -f4 | tr ',' '\n' | grep -qx deploy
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
  (( uid > 0 && uid <= max_uid )) && [[ ! -e /home/appuser && ! -L /home/appuser ]] &&
    [[ "$shell" == /usr/sbin/nologin || "$shell" == /sbin/nologin || "$shell" == /bin/false ]]
}
password_states() {
  [[ $(passwd -S contractor 2>/dev/null | awk '{print $2}') == L ]] &&
    [[ $(passwd -S returning 2>/dev/null | awk '{print $2}') == P ]]
}

aging_policy() {
  [[ $(getent shadow returning | cut -d: -f5-6) == 90:7 ]] &&
    [[ -z $(getent shadow returning | cut -d: -f8) ]] &&
    getent passwd returning >/dev/null
}
renamed_group() {
  ! getent group legacyops >/dev/null &&
    [[ $(getent group ops | cut -d: -f3) == $(cat /lesson/expected/ops-gid) ]] &&
    regular_file /opt/team-record.txt &&
    [[ $(stat -c %g /opt/team-record.txt) == $(cat /lesson/expected/ops-gid) ]] &&
    cmp -s /opt/team-record.txt /lesson/expected/team-record.txt
}
retained_home() {
  ! getent passwd retired >/dev/null && ! getent group retiredteam >/dev/null &&
    directory /home/retired && regular_file /home/retired/handover.txt &&
    cmp -s /home/retired/handover.txt /lesson/expected/handover.txt
}

check_task T1 'Create deploy with /home/deploy owned by deploy and /bin/bash as its login shell' 'Use useradd -m -s /bin/bash and inspect home ownership.' deploy_account
check_task T2 'Create webteam as the primary group of deploy and add deploy to the existing reviewers supplementary group' 'Create webteam, use usermod -g webteam deploy and usermod -aG reviewers deploy.' webteam_membership
check_task T3 'Allow deploy to run only /usr/bin/whoami as root without a password using /etc/sudoers.d/deploy' 'Use visudo; the file must be root-owned mode 440 and the full policy must allow only whoami as root.' restricted_sudo
check_task T4 'Create appuser as a system user with a non-login shell and no /home/appuser directory' 'Use useradd -r -M with a non-login shell.' service_account
check_task T5 'Lock the contractor password and unlock the returning password' 'Use usermod -L contractor and usermod -U returning; keep both accounts.' password_states
check_task T6 'Set returning password maximum age to 90 days and warning to 7 days and remove its account expiration' 'Use chage -M 90 -W 7 -E -1 returning.' aging_policy
check_task T7 'Rename legacyops to ops while preserving its GID and the group ownership of /opt/team-record.txt' 'Use groupmod -n ops legacyops; preserve the record and its numeric group.' renamed_group
check_task T8 'Delete retired and the retiredteam group while preserving /home/retired and its handover.txt contents' 'Use userdel without -r and remove retiredteam; retain the handover file unchanged.' retained_home

printf '\nResults: %s passed, %s failed\n' "$PASS" "$FAIL"
if (( FAIL == 0 )); then
  echo 'LAB_STATUS:COMPLETE'
  exit 0
fi
echo 'LAB_STATUS:INCOMPLETE'
exit 1
