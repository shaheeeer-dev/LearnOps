#!/bin/bash
# Lesson 1: Linux Basics — Validation Script
# Output format: TASK:id:description:PASS|FAIL:message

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

# ─── Task 1: /var/log exists ──────────────────────────────────────────────────
if [ -d "/var/log" ]; then
  check_task "T1" "Navigate to /var/log and list its contents" 0 "/var/log is available"
else
  check_task "T1" "Navigate to /var/log and list its contents" 1 "/var/log does not exist"
fi

# ─── Task 2: project/src directory exists ─────────────────────────────────────
if [ -d "/home/learner/workspace/project/src" ] && \
   [ -d "/home/learner/workspace/project/docs" ]; then
  check_task "T2" "Create ~/workspace/project/src and ~/workspace/project/docs" 0 "Directory structure exists"
else
  check_task "T2" "Create ~/workspace/project/src and ~/workspace/project/docs" 1 "Required directories not found"
fi

# ─── Task 3: New file created and copied ──────────────────────────────────────
TXT_FILES=$(find /home/learner/workspace/project -type f 2>/dev/null | wc -l)

if [ "$TXT_FILES" -ge 2 ]; then
  check_task "T3" "Create a file, write content to it, and copy it" 0 "Multiple files found"
else
  check_task "T3" "Create a file, write content to it, and copy it" 1 "Expected copied files not found"
fi

# ─── Task 4: Log files available ──────────────────────────────────────────────
LOG_COUNT=$(find /var/log -type f -name "*.log" 2>/dev/null | wc -l)

if [ "$LOG_COUNT" -gt 0 ]; then
  check_task "T4" "Find all .log files in /var/log" 0 "Found ${LOG_COUNT} log files"
else
  check_task "T4" "Find all .log files in /var/log" 1 "No log files found"
fi

# ─── Task 5: errors.log contains 'error' ──────────────────────────────────────
ERROR_COUNT=$(grep -ic "error" /home/learner/workspace/practice/errors.log 2>/dev/null || echo "0")

if [ "$ERROR_COUNT" -gt 0 ]; then
  check_task "T5" "Search for the word 'error' in /home/learner/workspace/practice/errors.log (case-insensitive)" 0 "Found ${ERROR_COUNT} matching lines"
else
  check_task "T5" "Search for the word 'error' in /home/learner/workspace/practice/errors.log (case-insensitive)" 1 "No matching lines found"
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