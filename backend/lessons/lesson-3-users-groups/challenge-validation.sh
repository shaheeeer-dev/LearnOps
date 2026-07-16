#!/bin/bash
# Lesson 3 Challenge: Users & Groups — validation

PASS=0
FAIL=0

check_task() {
  local id="$1"
  local description="$2"
  local result="$3"
  local message="$4"
  if [ "$result" -eq 0 ]; then
    echo "TASK:${id}:${description}:PASS:${message}"
    PASS=$((PASS + 1))
  else
    echo "TASK:${id}:${description}:FAIL:${message}"
    FAIL=$((FAIL + 1))
  fi
}

# T1: staging user exists with home
if id "staging" &>/dev/null && [ -d "/home/staging" ]; then
  check_task "C1" "Create user 'staging' with home directory" 0 "staging exists with /home/staging"
else
  check_task "C1" "Create user 'staging' with home directory" 1 "staging missing or home not present"
fi

# T2: ops group exists and staging is member
WEBTEAM_EXISTS=$(getent group ops 2>/dev/null)
STAGING_IN_OPS=$(id staging 2>/dev/null | grep -c ops || echo 0)
if [ -n "$WEBTEAM_EXISTS" ] && [ "$STAGING_IN_OPS" -gt "0" ]; then
  check_task "C2" "Group 'ops' exists and staging is a member" 0 "ops exists and staging is member"
else
  check_task "C2" "Group 'ops' exists and staging is a member" 1 "ops missing or staging not in group"
fi

# T3: svcuser exists with no login shell
APPUSER_SHELL=$(getent passwd svcuser 2>/dev/null | cut -d: -f7 || echo "")
if id "svcuser" &>/dev/null && ([ "$APPUSER_SHELL" = "/usr/sbin/nologin" ] || [ "$APPUSER_SHELL" = "/sbin/nologin" ] || [ "$APPUSER_SHELL" = "/bin/false" ]); then
  check_task "C3" "Create system user 'svcuser' with no login shell" 0 "svcuser exists with no-login shell"
else
  check_task "C3" "Create system user 'svcuser' with no login shell" 1 "svcuser missing or has login shell"
fi

# T4: staging has sudo or entry in sudoers.d
SUDO_ACCESS=$(id staging 2>/dev/null | grep -c "sudo\|wheel" || echo 0)
SUDOERS_FILE=$(ls /etc/sudoers.d/ 2>/dev/null | grep -c staging || echo 0)
if [ "$SUDO_ACCESS" -gt "0" ] || [ "$SUDOERS_FILE" -gt "0" ]; then
  check_task "C4" "Grant staging sudo access or sudoers.d entry" 0 "staging has sudo or sudoers entry"
else
  check_task "C4" "Grant staging sudo access or sudoers.d entry" 1 "staging has no sudo access"
fi

echo ""
echo "Results: ${PASS} passed, ${FAIL} failed"
if [ "$FAIL" -eq 0 ]; then
  echo "CHALLENGE_STATUS:COMPLETE"
  exit 0
else
  echo "CHALLENGE_STATUS:INCOMPLETE"
  exit 1
fi
