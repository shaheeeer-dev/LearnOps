#!/usr/bin/env bash
set -euo pipefail
mkdir -p /home/learner/workspace /opt/flow-practice
chown learner:learner /home/learner/workspace
cat > /opt/flow-practice/producer.sh <<'PRODUCER'
#!/bin/bash
case "${1-}" in
    ok) printf '%s\n' alpha beta; printf '%s\n' 'producer ready' >&2; exit 0 ;;
    fail) printf '%s\n' partial; printf '%s\n' 'producer failed' >&2; exit 7 ;;
    *) printf '%s\n' 'invalid mode' >&2; exit 2 ;;
esac
PRODUCER
cat > /opt/flow-practice/broken-export.sh <<'BROKEN'
#!/bin/bash
/opt/flow-practice/producer.sh fail | tee export.log
status=$?
printf 'pipeline status=%s\n' "$status"
exit "$status"
BROKEN
chmod 755 /opt/flow-practice/producer.sh /opt/flow-practice/broken-export.sh
printf '%s\n' 'web api' '' '*.log' 'path\here' > /opt/flow-practice/records.txt
printf '%s' 'last record' > /opt/flow-practice/unterminated.txt
: > /opt/flow-practice/empty.txt
printf '%s\n' 'Pipes, Redirection & Data Flow — Independent Practice'
printf '%s\n' 'Create ordinary executable Bash scripts in ~/workspace with #!/bin/bash and LF endings. Use Bash, the supplied producer, and coreutils such as cat, tr, and tee. Every script validates argument count before accessing arguments, running the producer, or writing files. Wrong count or a mode other than ok or fail must produce no stdout, stderr invalid arguments followed by a newline, exit 2, and leave existing output files unchanged. Valid filenames and directories are writable, already have existing parent directories, and may contain spaces. Files are ordinary files, not special devices; handling unavailable paths is outside the graded contract. Do not prompt or start background work. Successful commands exit 0 unless the task specifies preserving a producer failure. The producer is /opt/flow-practice/producer.sh. In ok mode it writes alpha and beta as separate newline-terminated stdout records, stderr producer ready followed by a newline, and exits 0. In fail mode it writes partial followed by a newline to stdout, stderr producer failed followed by a newline, and exits 7. Invoke the supplied producer; do not recreate its output.'
printf '%s\n' 'Read the lesson or challenge for full contracts. No walkthrough is provided.'
printf '%s\n' '1. Create executable mirror.sh that accepts an output filename and uses tee to copy stdin unchanged to stdout and overwrite that file'
printf '%s\n' '2. Create executable audit.sh that accepts ok or fail and an existing directory, saves producer diagnostics to errors.txt and tees producer stdout to data.txt and the terminal, preserving the pipeline status'
printf '%s\n' '3. Create executable combined.sh that accepts ok or fail and an output filename, merges producer stderr into stdout before uppercasing both through tr and appending to the file, emits nothing to the terminal, and preserves the pipeline status'
