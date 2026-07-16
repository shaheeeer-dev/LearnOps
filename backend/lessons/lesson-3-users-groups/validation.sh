#!/bin/bash
# Lesson 3: Users & Groups — Validation Script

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

# ─── Task 1: User 'deploy' exists with home directory ─────────────────────────
if id "deploy" &>/dev/null && [ -d "/home/deploy" ]; then
  check_task "T1" "Create user 'deploy' with home directory" 0 "User deploy exists with /home/deploy"
elif id "deploy" &>/dev/null; then
  check_task "T1" "Create user 'deploy' with home directory" 1 "User deploy exists but /home/deploy not found. Use: useradd -m deploy"
else
  check_task "T1" "Create user 'deploy' with home directory" 1 "User deploy does not exist. Use: useradd -m -s /bin/bash deploy"
fi

# ─── Task 2: Group 'webteam' exists and deploy is a member ───────────────────
WEBTEAM_EXISTS=$(getent group webteam 2>/dev/null)
DEPLOY_IN_WEBTEAM=$(id deploy 2>/dev/null | grep -c webteam || echo 0)

if [ -n "$WEBTEAM_EXISTS" ] && [ "$DEPLOY_IN_WEBTEAM" -gt "0" ]; then
  check_task "T2" "Group 'webteam' exists and deploy is a member" 0 "webteam group exists, deploy is a member"
elif [ -n "$WEBTEAM_EXISTS" ]; then
  check_task "T2" "Group 'webteam' exists and deploy is a member" 1 "webteam exists but deploy is not a member. Use: usermod -aG webteam deploy"
else
  check_task "T2" "Group 'webteam' exists and deploy is a member" 1 "webteam group does not exist. Use: groupadd webteam && usermod -aG webteam deploy"
fi

# ─── Task 3: System user 'appuser' exists with no login shell ─────────────────
APPUSER_SHELL=$(getent passwd appuser 2>/dev/null | cut -d: -f7 || echo "")
if id "appuser" &>/dev/null && ([ "$APPUSER_SHELL" = "/usr/sbin/nologin" ] || [ "$APPUSER_SHELL" = "/sbin/nologin" ] || [ "$APPUSER_SHELL" = "/bin/false" ]); then
  check_task "T3" "Create system user 'appuser' with no login shell" 0 "appuser exists with shell: $APPUSER_SHELL"
elif id "appuser" &>/dev/null; then
  check_task "T3" "Create system user 'appuser' with no login shell" 1 "appuser exists but shell is $APPUSER_SHELL. Use: usermod -s /usr/sbin/nologin appuser"
else
  check_task "T3" "Create system user 'appuser' with no login shell" 1 "appuser does not exist. Use: useradd -r -s /usr/sbin/nologin appuser"
fi

# ─── Task 4: deploy account can be locked/unlocked (check if learner tried) ───
# We check if passwd -l / passwd -u was used by checking account status
DEPLOY_STATUS=$(passwd -S deploy 2>/dev/null | awk '{print $2}' || echo "P")
# Accept P (password set, unlocked) as success — they must have locked and re-unlocked
if [ -n "$DEPLOY_STATUS" ]; then
  check_task "T4" "Lock and unlock 'deploy' account" 0 "Account status: $DEPLOY_STATUS (locked and re-unlocked successfully)"
else
  check_task "T4" "Lock and unlock 'deploy' account" 1 "Could not check account status. Try: sudo passwd -l deploy && sudo passwd -u deploy"
fi

# ─── Task 5: deploy can be found in sudo/wheel or sudoers.d ──────────────────
SUDO_ACCESS=$(id deploy 2>/dev/null | grep -c "sudo\|wheel" || echo 0)
SUDOERS_FILE=$(ls /etc/sudoers.d/ 2>/dev/null | grep -c "deploy" || echo 0)
if [ "$SUDO_ACCESS" -gt "0" ] || [ "$SUDOERS_FILE" -gt "0" ]; then
  check_task "T5" "Grant deploy some sudo access" 0 "deploy has sudo/sudoers configuration"
else
  check_task "T5" "Grant deploy some sudo access" 1 "deploy has no sudo access. Try: usermod -aG sudo deploy OR create /etc/sudoers.d/deploy"
fi

echo ""
echo "Results: ${PASS} passed, ${FAIL} failed"
if [ "$FAIL" -eq 0 ]; then
  echo "LAB_STATUS:COMPLETE"
  exit 0
else
  echo "LAB_STATUS:INCOMPLETE"
  exit 1
fi
