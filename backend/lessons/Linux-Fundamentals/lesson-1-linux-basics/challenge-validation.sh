#!/bin/bash
# Lesson 1 Challenge: The Mystery Server — validation

PASS=0
FAIL=0
AUDIT="/home/learner/workspace/server-audit.txt"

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

# Task 1: audit file exists
if [ -f "$AUDIT" ]; then
  check_task "C1" "Create server-audit.txt summary file" 0 "Audit file found"
else
  check_task "C1" "Create server-audit.txt summary file" 1 "Create ~/workspace/server-audit.txt with your findings"
fi

# Task 2: audit mentions config or log findings
if [ -f "$AUDIT" ] && grep -qiE 'config|log|nginx|error|find' "$AUDIT"; then
  check_task "C2" "Document config and log findings in audit file" 0 "Audit contains relevant findings"
else
  check_task "C2" "Document config and log findings in audit file" 1 "Include config files and log analysis in your audit"
fi

# Task 3: audit has meaningful length (not empty one-liner)
if [ -f "$AUDIT" ] && [ "$(wc -l < "$AUDIT")" -ge 3 ]; then
  check_task "C3" "Provide a detailed audit (at least 3 lines)" 0 "Audit file has sufficient detail"
else
  check_task "C3" "Provide a detailed audit (at least 3 lines)" 1 "Write a more complete audit with multiple findings"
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
