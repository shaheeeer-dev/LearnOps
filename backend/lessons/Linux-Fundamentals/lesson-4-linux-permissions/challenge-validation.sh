#!/bin/bash
# Lesson 4 Challenge: Permission Cleanup — validation

PASS=0
FAIL=0
BASE="/home/learner/workspace/permissions-challenge"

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

# T1: script.sh executable
if [ -x "${BASE}/script.sh" ]; then
  check_task "C1" "Make script.sh executable" 0 "script.sh is executable"
else
  check_task "C1" "Make script.sh executable" 1 "script.sh is not executable"
fi

# T2: secrets.env permissions 600
SECRETS_PERMS=$(stat -c "%a" "${BASE}/secrets.env" 2>/dev/null || echo "000")
if [ "$SECRETS_PERMS" = "600" ]; then
  check_task "C2" "Secure secrets.env with chmod 600" 0 "secrets.env permissions are 600"
else
  check_task "C2" "Secure secrets.env with chmod 600" 1 "Expected 600 but got ${SECRETS_PERMS}"
fi

# T3: report.txt perms 640 and owner learner:developers
REPORT_PERMS=$(stat -c "%a" "${BASE}/report.txt" 2>/dev/null || echo "000")
REPORT_OWNER=$(stat -c "%U:%G" "${BASE}/report.txt" 2>/dev/null || echo "unknown")
if [ "$REPORT_PERMS" = "640" ] && [ "$REPORT_OWNER" = "learner:developers" ]; then
  check_task "C3" "Set report.txt to 640 and owner learner:developers" 0 "report.txt correct"
else
  check_task "C3" "Set report.txt to 640 and owner learner:developers" 1 "report.txt perms=${REPORT_PERMS} owner=${REPORT_OWNER}"
fi

# T4: webroot perms 755
WEBROOT_PERMS=$(stat -c "%a" "${BASE}/webroot" 2>/dev/null || echo "000")
if [ "$WEBROOT_PERMS" = "755" ]; then
  check_task "C4" "Fix webroot permissions to 755" 0 "webroot perms are 755"
else
  check_task "C4" "Fix webroot permissions to 755" 1 "Expected 755 but got ${WEBROOT_PERMS}"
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
