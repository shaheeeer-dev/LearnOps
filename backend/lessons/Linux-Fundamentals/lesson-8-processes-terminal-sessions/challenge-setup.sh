#!/usr/bin/env bash
set -euo pipefail
export LC_ALL=C
mkdir -p /opt/process-lab /lesson/expected
chmod 700 /lesson/expected
for name in lo-observer lo-paused lo-retired lo-keeper lo-batch lo-nice lo-detached lo-session lo-stale lo-review; do
  cp /bin/sleep "/opt/process-lab/$name"
  chmod 755 "/opt/process-lab/$name"
done
start_worker() {
  local name=$1 pid=''
  runuser -u learner -- "/opt/process-lab/$name" 7200 </dev/null >/dev/null 2>&1 &
  for attempt in {1..60}; do
    pid=$(pgrep -u learner -x "$name" || true)
    [[ "$pid" =~ ^[1-9][0-9]*$ ]] && break
    sleep 0.05
  done
  [[ "$pid" =~ ^[1-9][0-9]*$ ]] || { echo "Worker did not start: $name" >&2; exit 1; }
  # Preserve identity with the kernel start time as well as the PID.
  printf '%s %s\n' "$pid" "$(awk '{print $22}' /proc/"$pid"/stat)" > "/lesson/expected/$name"
}
start_worker lo-stale
start_worker lo-keeper
start_worker lo-paused
read -r paused_pid _ < /lesson/expected/lo-paused
runuser -u learner -- kill -STOP "$paused_pid"
for attempt in {1..60}; do
  [[ $(ps -p "$paused_pid" -o stat=) == T* ]] && break
  sleep 0.05
done
[[ $(ps -p "$paused_pid" -o stat=) == T* ]] || exit 1
echo 'All practice workers belong to learner. No sudo is needed.'
echo 'lo-paused starts stopped; use ps and pgrep to inspect the supplied workers.'
echo 'Practice executables are copies of sleep. Leave successful processes and sessions alive until validation.'
printf '%s\n' '1. Terminate the supplied lo-stale process while leaving the original lo-keeper alive and not stopped'
printf '%s\n' '2. Resume the supplied lo-paused process and set its niceness to 12, leaving it alive and not stopped'
printf '%s\n' '3. Start /opt/process-lab/lo-review 7200 as learner using nohup with niceness 8, redirect input from /dev/null and both output streams to ~/workspace/review.log, and save its PID alone in ~/workspace/review.pid, leaving it alive and not stopped'
printf '%s\n' '4. Create a detached learner tmux session named review with a pane running exec /opt/process-lab/lo-session 7200'
