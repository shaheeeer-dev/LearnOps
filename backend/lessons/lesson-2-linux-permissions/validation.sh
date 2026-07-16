#!/bin/bash
# Lesson 2: Linux Permissions — Validation Script

PASS=0
FAIL=0
LAB_DIR="/home/learner/workspace/permissions-lab"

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

# ─── Task 1: script.sh is executable ──────────────────────────────────────────
SCRIPT_PERMS=$(stat -c "%a" "${LAB_DIR}/script.sh" 2>/dev/null || echo "000")
if [ -x "${LAB_DIR}/script.sh" ]; then
  check_task "T1" "Make script.sh executable (chmod 755 or similar)" 0 "script.sh has execute permission (${SCRIPT_PERMS})"
else
  check_task "T1" "Make script.sh executable (chmod 755 or similar)" 1 "script.sh is not executable. Current permissions: ${SCRIPT_PERMS}. Use: chmod 755 script.sh"
fi

# ─── Task 2: report.txt permissions are 640 ───────────────────────────────────
REPORT_PERMS=$(stat -c "%a" "${LAB_DIR}/report.txt" 2>/dev/null || echo "000")
if [ "$REPORT_PERMS" = "640" ]; then
  check_task "T2" "Set report.txt permissions to 640" 0 "Permissions are 640 (rw-r-----)"
else
  check_task "T2" "Set report.txt permissions to 640" 1 "Expected 640 but got ${REPORT_PERMS}. Use: chmod 640 report.txt"
fi

# ─── Task 3: report.txt owned by learner:developers ───────────────────────────
REPORT_OWNER=$(stat -c "%U:%G" "${LAB_DIR}/report.txt" 2>/dev/null || echo "unknown")
if [ "$REPORT_OWNER" = "learner:developers" ]; then
  check_task "T3" "Change report.txt ownership to learner:developers" 0 "Owner is learner:developers"
else
  check_task "T3" "Change report.txt ownership to learner:developers" 1 "Expected learner:developers but got ${REPORT_OWNER}. Use: sudo chown learner:developers report.txt"
fi

# ─── Task 4: secrets.env is 600 ───────────────────────────────────────────────
SECRETS_PERMS=$(stat -c "%a" "${LAB_DIR}/secrets.env" 2>/dev/null || echo "000")
if [ "$SECRETS_PERMS" = "600" ]; then
  check_task "T4" "Secure secrets.env with chmod 600" 0 "Permissions are 600 (rw-------) — only owner can read"
else
  check_task "T4" "Secure secrets.env with chmod 600" 1 "Expected 600 but got ${SECRETS_PERMS}. Use: chmod 600 secrets.env"
fi

# ─── Task 5: webroot permissions are 755 (not 777) ────────────────────────────
WEBROOT_PERMS=$(stat -c "%a" "${LAB_DIR}/webroot" 2>/dev/null || echo "000")
if [ "$WEBROOT_PERMS" = "755" ]; then
  check_task "T5" "Fix webroot permissions to 755 (remove 777)" 0 "webroot permissions are 755 (rwxr-xr-x)"
else
  check_task "T5" "Fix webroot permissions to 755 (remove 777)" 1 "Expected 755 but got ${WEBROOT_PERMS}. Use: chmod 755 webroot/"
fi

# ─── Summary ──────────────────────────────────────────────────────────────────
echo ""
echo "Results: ${PASS} passed, ${FAIL} failed"
if [ "$FAIL" -eq 0 ]; then
  echo "LAB_STATUS:COMPLETE"
  exit 0
else
  echo "LAB_STATUS:INCOMPLETE"
  exit 1
fi
