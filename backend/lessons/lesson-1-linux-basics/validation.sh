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

# ─── Task 1: myproject/src directory exists ────────────────────────────────────
if [ -d "/home/learner/workspace/myproject/src" ]; then
  check_task "T1" "Create /home/learner/workspace/myproject/src directory" 0 "Directory exists"
else
  check_task "T1" "Create /home/learner/workspace/myproject/src directory" 1 "Directory not found at /home/learner/workspace/myproject/src"
fi

# ─── Task 2: notes.txt was copied to myproject ────────────────────────────────
if [ -f "/home/learner/workspace/myproject/notes.txt" ]; then
  check_task "T2" "Copy notes.txt to /home/learner/workspace/myproject/" 0 "File found"
else
  check_task "T2" "Copy notes.txt to /home/learner/workspace/myproject/" 1 "notes.txt not found in /home/learner/workspace/myproject/"
fi

# ─── Task 3: Original notes.txt still exists (was copied, not moved) ──────────
if [ -f "/home/learner/workspace/practice/notes.txt" ]; then
  check_task "T3" "Original notes.txt still exists in practice/ (use cp, not mv)" 0 "Original preserved"
else
  check_task "T3" "Original notes.txt still exists in practice/ (use cp, not mv)" 1 "Original was removed — use cp to copy, not mv to move"
fi

# ─── Task 4: errors.log contains ERROR lines ──────────────────────────────────
ERROR_COUNT=$(grep -c "ERROR" /home/learner/workspace/practice/errors.log 2>/dev/null || echo "0")
if [ "$ERROR_COUNT" -gt "0" ]; then
  check_task "T4" "Verify you can find ERROR lines in errors.log (grep used)" 0 "Found ${ERROR_COUNT} ERROR lines"
else
  check_task "T4" "Verify you can find ERROR lines in errors.log" 1 "Could not find ERROR lines — try: grep ERROR errors.log"
fi

# ─── Task 5: Additional file was created (any new file in workspace) ──────────
NEW_FILES=$(find /home/learner/workspace -name "*.txt" -newer /home/learner/workspace/practice/notes.txt 2>/dev/null | wc -l)
if [ "$NEW_FILES" -gt "0" ] || [ -d "/home/learner/workspace/myproject" ]; then
  check_task "T5" "Created new files or directories in the workspace" 0 "New content found in workspace"
else
  check_task "T5" "Created new files or directories in the workspace" 1 "No new files detected — try creating files with touch"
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
