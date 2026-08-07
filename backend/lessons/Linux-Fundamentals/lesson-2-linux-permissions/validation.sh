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
  check_task "T1" "Make script.sh executable" 0 "script.sh is executable (${SCRIPT_PERMS})"
else
  check_task "T1" "Make script.sh executable" 1 "Not executable. Current: ${SCRIPT_PERMS}. Use: chmod 755 script.sh"
fi

# ─── Task 2: report.txt permissions are 640 ───────────────────────────────────
REPORT_PERMS=$(stat -c "%a" "${LAB_DIR}/report.txt" 2>/dev/null || echo "000")
if [ "$REPORT_PERMS" = "640" ]; then
  check_task "T2" "Set report.txt to 640" 0 "Permissions are 640 (rw-r-----)"
else
  check_task "T2" "Set report.txt to 640" 1 "Expected 640, got ${REPORT_PERMS}. Use: chmod 640 report.txt"
fi

# ─── Task 3: shared/ directory permissions are 770 ────────────────────────────
SHARED_PERMS=$(stat -c "%a" "${LAB_DIR}/shared" 2>/dev/null || echo "000")
if [ "$SHARED_PERMS" = "770" ]; then
  check_task "T3" "Set shared/ directory to 770" 0 "Permissions are 770 (rwxrwx---)"
else
  check_task "T3" "Set shared/ directory to 770" 1 "Expected 770, got ${SHARED_PERMS}. Use: chmod 770 shared"
fi

# ─── Task 4: secrets.env is 600 ───────────────────────────────────────────────
SECRETS_PERMS=$(stat -c "%a" "${LAB_DIR}/secrets.env" 2>/dev/null || echo "000")
if [ "$SECRETS_PERMS" = "600" ]; then
  check_task "T4" "Secure secrets.env with 600" 0 "Permissions are 600 (rw-------)"
else
  check_task "T4" "Secure secrets.env with 600" 1 "Expected 600, got ${SECRETS_PERMS}. Use: chmod 600 secrets.env"
fi

# ─── Task 5: webroot permissions are 755 ──────────────────────────────────────
WEBROOT_PERMS=$(stat -c "%a" "${LAB_DIR}/webroot" 2>/dev/null || echo "000")
if [ "$WEBROOT_PERMS" = "755" ]; then
  check_task "T5" "Fix webroot to 755" 0 "Permissions are 755 (rwxr-xr-x)"
else
  check_task "T5" "Fix webroot to 755" 1 "Expected 755, got ${WEBROOT_PERMS}. Use: chmod 755 webroot"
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
