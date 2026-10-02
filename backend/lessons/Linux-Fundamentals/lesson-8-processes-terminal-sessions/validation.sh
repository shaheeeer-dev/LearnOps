#!/usr/bin/env bash
set -u
export LC_ALL=C
PASS=0
FAIL=0
learner_uid=$(id -u learner)
check_task() {
  local id=$1 description=$2 hint=$3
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
state_of() { ps -p "$1" -o stat= 2>/dev/null | tr -d '[:space:]'; }
alive() {
  local state
  state=$(state_of "$1")
  [[ -n "$state" && "$state" != Z* && "$state" != X* ]]
}
running() { alive "$1" && [[ $(state_of "$1") != [Tt]* ]]; }
identity() {
  local pid=$1 name=$2
  [[ "$pid" =~ ^[1-9][0-9]*$ ]] && alive "$pid" &&
    [[ $(ps -p "$pid" -o uid= | tr -d '[:space:]') == "$learner_uid" ]] &&
    [[ $(ps -p "$pid" -o args=) == "/opt/process-lab/$name 7200" ]]
}
original_pid() { awk '{print $1}' "/lesson/expected/$1"; }
original_alive() {
  local pid start
  read -r pid start < "/lesson/expected/$1"
  identity "$pid" "$1" &&
    [[ $(awk '{print $22}' /proc/"$pid"/stat 2>/dev/null) == "$start" ]]
}
original_running() { original_alive "$1" && running "$(original_pid "$1")"; }
niceness() { [[ $(ps -p "$1" -o ni= 2>/dev/null | tr -d '[:space:]') == "$2" ]]; }
ids_saved() {
  local pid ppid extra expected_pid file=/home/learner/workspace/process-ids.txt
  regular_file "$file" && original_running lo-observer || return 1
  # Exactly two numeric fields; harmless leading/trailing whitespace is allowed.
  [[ $(wc -w < "$file") -eq 2 ]] || return 1
  read -r pid ppid extra < "$file" || return 1
  expected_pid=$(original_pid lo-observer)
  [[ "$pid" == "$expected_pid" && "$ppid" == "$(ps -p "$expected_pid" -o ppid= | tr -d '[:space:]')" ]]
}
paused_resumed() { original_running lo-paused; }
terminated_only() {
  local pid
  original_running lo-keeper || return 1
  ! original_alive "$1" || return 1
  for pid in $(pgrep -u learner -x "$1" 2>/dev/null); do
    alive "$pid" && return 1
  done
  return 0
}
retired_terminated() { terminated_only lo-retired; }
batch_reniced() { original_running lo-batch && niceness "$(original_pid lo-batch)" 10; }
saved_pid() {
  regular_file "$1" || return 1
  local pid
  pid=$(cat "$1")
  [[ "$pid" =~ ^[1-9][0-9]*$ ]] || return 1
  printf '%s' "$pid"
}
nice_started() {
  local pid
  pid=$(saved_pid /home/learner/workspace/nice.pid) || return 1
  identity "$pid" lo-nice && running "$pid" && niceness "$pid" 5
}
nohup_started() {
  local name=$1 stem=$2 required_nice=${3:-} pid mask fd target
  pid=$(saved_pid "/home/learner/workspace/$stem.pid") || return 1
  identity "$pid" "$name" && running "$pid" || return 1
  [[ -z "$required_nice" ]] || niceness "$pid" "$required_nice" || return 1
  mask=$(awk '/^SigIgn:/ {print $2}' /proc/"$pid"/status 2>/dev/null)
  [[ "$mask" =~ ^[[:xdigit:]]+$ ]] && (( (16#$mask & 1) == 1 )) || return 1
  regular_file "/home/learner/workspace/$stem.log" || return 1
  for fd in 0 1 2; do
    target=$(runuser -u learner -- readlink /proc/"$pid"/fd/"$fd" 2>/dev/null) || return 1
    if [[ "$fd" == 0 ]]; then
      [[ "$target" == /dev/null ]] || return 1
    else
      [[ "$target" == "/home/learner/workspace/$stem.log" ]] || return 1
    fi
  done
}
detached_started() { nohup_started lo-detached detached; }
tmux_ready() {
  local name=$1 session pid
  session=$(runuser -u learner -- tmux display-message -p -t "=$name:" '#{session_name} #{session_attached}' 2>/dev/null) || return 1
  [[ "$session" == "$name 0" ]] || return 1
  for pid in $(runuser -u learner -- tmux list-panes -s -t "=$name" -F '#{pane_pid}' 2>/dev/null); do
    identity "$pid" lo-session && running "$pid" && return 0
  done
  return 1
}
study_session() { tmux_ready study; }
stale_terminated() { terminated_only lo-stale; }
paused_recovered() { original_running lo-paused && niceness "$(original_pid lo-paused)" 12; }
review_started() { nohup_started lo-review review 8; }
review_session() { tmux_ready review; }

check_task T1 'Save the supplied lo-observer PID and PPID as two numbers on one line in ~/workspace/process-ids.txt and keep that process alive' 'Use ps -C lo-observer -o pid=,ppid= and save one line with both IDs.' ids_saved
check_task T2 'Resume the supplied stopped lo-paused process and leave it alive and not stopped' 'Find the current lo-paused PID and send CONT; do not replace it with another process.' paused_resumed
check_task T3 'Terminate the supplied lo-retired process while leaving the original lo-keeper alive and not stopped' 'Inspect exact-name matches and terminate lo-retired while preserving lo-keeper.' retired_terminated
check_task T4 'Set the supplied lo-batch process niceness to 10 and leave it alive and not stopped' 'Inspect lo-batch and use renice -n 10 -p PID.' batch_reniced
check_task T5 'Start /opt/process-lab/lo-nice 7200 as learner with niceness 5 and save its PID alone in ~/workspace/nice.pid, leaving it alive and not stopped' 'Start the supplied command with nice -n 5 and save $! immediately.' nice_started
check_task T6 'Start /opt/process-lab/lo-detached 7200 with nohup as learner, redirect input from /dev/null and both output streams to ~/workspace/detached.log, and save its PID alone in ~/workspace/detached.pid, leaving it alive and not stopped' 'Use nohup with both output streams redirected to detached.log, input from /dev/null, and save $!.' detached_started
check_task T7 'Create a detached learner tmux session named study with a pane running exec /opt/process-lab/lo-session 7200' 'Use tmux new-session -d -s study with exec /opt/process-lab/lo-session 7200 as its command.' study_session

printf '\nResults: %s passed, %s failed\n' "$PASS" "$FAIL"
if (( FAIL == 0 )); then
  echo 'LAB_STATUS:COMPLETE'
  exit 0
fi
echo 'LAB_STATUS:INCOMPLETE'
exit 1
