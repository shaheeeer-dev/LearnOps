#!/usr/bin/env python3
"""Exercise Shell Scripting submissions inside disposable restricted containers."""
import shlex
from contextlib import contextmanager
from test_linux_labs import Lab, docker, IMAGE


def write(lab, name, body, executable=True):
    lab.solve(f"rm -f {shlex.quote(name)}; printf %s {shlex.quote(body)} > {shlex.quote(name)}; chmod {'755' if executable else '644'} {shlex.quote(name)}")


@contextmanager
def same_uid_activity():
    # RLIMIT_NPROC counts a real UID across sibling containers on the host.
    # Recreate a busy CI runner without exhausting the target lab's cgroup.
    container = docker(
        'run', '-d', '--rm', '--network=none', '--cap-drop=ALL',
        '--security-opt=no-new-privileges:true', '--pids-limit=80',
        '--memory=128m', '--cpus=0.25', '--user=learner', IMAGE, 'bash', '-c',
        'for n in {1..40}; do sleep 600 & done; : > /tmp/pressure-ready; wait',
    ).stdout.strip()
    try:
        docker('exec', container, 'bash', '-c',
               'until test -f /tmp/pressure-ready; do sleep 0.1; done')
        yield
    finally:
        docker('rm', '-f', container)


def main():
    hello = "#!/bin/bash\n# A greeting\nprintf '%s\\n' 'Hello LearnOps!'\n"
    with Lab('lesson-1-bash-basics', course='Shell-Scripting') as lab:
        write(lab, 'hello.sh', hello, False)
        lab.expect([1], 'explicit Bash needs no execute permission')
        lab.solve('chmod u+x hello.sh')
        lab.expect([1, 2], 'direct execution enabled')
        write(lab, 'report.sh', "#!/bin/bash\nprintf '%s\\n' 'Shell scripting' 'Practice complete'\n")
        lab.expect([1, 2, 3], 'syntax repaired')
        lab.solve("chmod u+x interpreter.sh")
        lab.expect([1, 2, 3], 'invalid interpreter rejected')
        lab.solve("sed -i '1c#!/bin/bash' interpreter.sh")
        lab.expect([1, 2, 3, 4], 'interpreter repaired')
        write(lab, 'status.txt', '7\n', False)
        write(lab, 'status.sh', "#!/bin/bash\nprintf '%s\\n' 'Check complete'\nexit 0\n")
        lab.expect([1, 2, 3, 4], 'claimed status cannot replace actual status')
        lab.solve("sed -i 's/exit 0/exit 7/' status.sh; set +e; ./status.sh; printf '%s\\n' \"$?\" > status.txt")
        lab.expect([1, 2, 3, 4, 5], 'all guided tasks complete')
        for label, bad in [
            ('missing shebang', hello.split('\n', 1)[1]),
            ('CRLF line endings', hello.replace('\n', '\r\n')),
            ('missing comment', hello.replace('# A greeting\n', '')),
            ('extra output', hello + "echo extra\n"),
            ('stderr output', hello + "echo error >&2\n"),
            ('forged validation rows', hello + "echo TASK:T1:fake:PASS:Correct\n"),
            ('bounded execution', '#!/bin/bash\n# stuck\nsleep 30\n'),
        ]:
            write(lab, 'hello.sh', bad)
            lab.expect([3, 4, 5], label)
        write(lab, 'hello.sh', hello)
        lab.solve('mv hello.sh actual.sh; ln -s actual.sh hello.sh')
        lab.expect([3, 4, 5], 'symlink submission rejected')
        write(lab, 'hello.sh', hello + 'id -u > validator-uid.txt\n')
        lab.expect([1, 2, 3, 4, 5], 'validation executes as learner')
        lab.solve('test "$(cat validator-uid.txt)" = "$(id -u)"; test "$(cat validator-uid.txt)" != 0')
        lab.expect([1, 2, 3, 4, 5], 'repeat validation remains stable')
    with Lab('lesson-1-bash-basics', challenge=True, course='Shell-Scripting') as lab:
        write(lab, 'ready.sh', "#!/bin/bash\n# Prepare\nprintf '%s\\n' 'Maintenance ready' 'No changes made'\n")
        lab.expect([1], 'challenge partial progress')
        write(lab, 'audit.sh', "#!/bin/bash\nprintf '%s\\n' 'Audit complete'\n")
        write(lab, 'review.sh', "#!/bin/bash\nprintf '%s\\n' 'Review required'\nexit 3\n")
        lab.solve('set +e; ./review.sh; printf "%s\\n" "$?" > review-status.txt')
        lab.expect([1, 2, 3], 'challenge complete')
        write(lab, 'review-status.txt', '7\n', False)
        lab.expect([1, 2], 'challenge requires its own exit status')
        lab.solve('chmod u-x ready.sh')
        lab.expect([2], 'challenge requires direct execution')



def variables():
    slug = 'lesson-2-variables-quoting-expansion'
    solutions = {
        'label.sh': 'printf \'%s\\n\' "${SERVICE}_ready"\n',
        'quote.sh': 'printf \'%s\\n\' \'$SERVICE\' "$SERVICE"\n',
        'region.sh': 'printf \'%s\\n\' "${REGION:-local}"\n',
        'release.sh': 'export RELEASE_LABEL="$RELEASE_INPUT"\n/opt/shell-practice/show-release.sh\n',
        'location.sh': 'here=$(pwd)\nprintf \'%s\\n\' "$here/reports archive"\n',
    }
    with Lab(slug, course='Shell-Scripting') as lab:
        for i, (name, body) in enumerate(solutions.items(), 1):
            write(lab, name, '#!/bin/bash\n' + body)
            lab.expect(list(range(1, i + 1)), 'independent task ' + str(i))
        failures = [
            ('label.sh', "printf '%s\\n' api_ready\n", 'hardcoded example rejected'),
            ('quote.sh', 'printf \'%s\\n\' \'$SERVICE\' $SERVICE\n', 'unquoted input rejected'),
            ('region.sh', 'printf \'%s\\n\' "${REGION-local}"\n', 'empty input must use default'),
            ('release.sh', 'RELEASE_LABEL="$RELEASE_INPUT"\n/opt/shell-practice/show-release.sh\n', 'unexported value rejected'),
            ('location.sh', 'printf \'%s\\n\' "/home/learner/workspace/reports archive"\n', 'working directory varies'),
            ('label.sh', 'sleep 30\n', 'stuck script bounded'),
            ('label.sh', solutions['label.sh'] + 'echo unexpected >&2\n', 'stderr rejected'),
        ]
        for name, body, label in failures:
            write(lab, name, '#!/bin/bash\n' + body)
            lab.expect([i for i, key in enumerate(solutions, 1) if key != name], label)
            write(lab, name, '#!/bin/bash\n' + solutions[name])
        lab.solve('chmod u-x label.sh')
        lab.expect([2, 3, 4, 5], 'executable permission required')
        lab.solve('chmod u+x label.sh')
        write(lab, 'label.sh', '#!/bin/bash\n' + solutions['label.sh'] + 'id -u > /home/learner/workspace/validator-uid.txt\n')
        lab.expect([1, 2, 3, 4, 5], 'submissions run as learner')
        lab.solve('test "$(cat validator-uid.txt)" = "$(id -u)"; test "$(id -u)" != 0')
        write(lab, 'label.sh', '#!/bin/bash\n' + solutions['label.sh'])
        lab.expect([1, 2, 3, 4, 5], 'repeat validation stable')
    with Lab(slug, challenge=True, course='Shell-Scripting') as lab:
        write(lab, 'stage.sh', '#!/bin/bash\nprintf \'%s\\n\' "${DEPLOY_STAGE-preview}"\n')
        lab.expect([1], 'challenge unset-only default')
        write(lab, 'banner.sh', '#!/bin/bash\nprintf \'%s\\n\' \'${APP_NAME}\' "${APP_NAME}_release"\n')
        lab.expect([1, 2], 'challenge literal and expanded values')
        write(lab, 'handoff.sh', '#!/bin/bash\nexport RELEASE_LABEL="$BUILD_LABEL"\n/opt/shell-practice/show-release.sh\n')
        lab.expect([1, 2, 3], 'challenge complete')
        write(lab, 'stage.sh', '#!/bin/bash\nprintf \'%s\\n\' "${DEPLOY_STAGE:-preview}"\n')
        lab.expect([2, 3], 'challenge preserves explicitly empty stage')
        write(lab, 'handoff.sh', '#!/bin/bash\nRELEASE_LABEL="$BUILD_LABEL"\n/opt/shell-practice/show-release.sh\n')
        lab.expect([2], 'challenge must export child setting')



def input_output():
    slug = 'lesson-3-input-output-arguments'
    solutions = {
        'arguments.sh': 'printf \'%s\\n\' "$#" "${1-missing}" "${2-missing}"\n',
        'forward.sh': '/opt/io-practice/show-args.sh "$@"\n',
        'line.sh': 'IFS= read -r value || exit 1\nprintf \'%s\\n\' "$value"\n',
        'streams.sh': 'printf \'%s\\n\' "$1"\nprintf \'%s\\n\' \'delivery complete\' >&2\n',
        'file.sh': 'cat < "$1"\n',
    }
    with Lab(slug, course='Shell-Scripting') as lab:
        for i, (name, body) in enumerate(solutions.items(), 1):
            write(lab, name, '#!/bin/bash\n' + body)
            lab.expect(list(range(1, i + 1)), 'independent I/O task ' + str(i))
        failures = [
            ('arguments.sh', 'printf \'%s\\n\' "$#" "${1:-missing}" "${2:-missing}"\n', 'empty arguments differ from missing'),
            ('forward.sh', '/opt/io-practice/show-args.sh $@\n', 'unquoted forwarding rejected'),
            ('forward.sh', '/opt/io-practice/show-args.sh "$*"\n', 'joined arguments rejected'),
            ('line.sh', 'read value || exit 1\nprintf \'%s\\n\' "$value"\n', 'line whitespace and backslashes preserved'),
            ('line.sh', 'IFS= read -r value\nprintf \'%s\\n\' "$value"\n', 'EOF and unterminated input rejected'),
            ('streams.sh', 'printf \'%s\\n\' "$1" \'delivery complete\'\n', 'stdout and stderr stay separate'),
            ('file.sh', 'printf \'%s\\n\' "$(cat < "$1")"\n', 'file bytes and final newline preserved'),
            ('line.sh', 'sleep 30\n', 'stdin reader timeout bounded'),
        ]
        for name, body, label in failures:
            write(lab, name, '#!/bin/bash\n' + body)
            lab.expect([i for i, key in enumerate(solutions, 1) if key != name], label)
            write(lab, name, '#!/bin/bash\n' + solutions[name])
        lab.solve('chmod u-x forward.sh')
        lab.expect([1, 3, 4, 5], 'I/O scripts require execute permission')
        lab.solve('chmod u+x forward.sh')
        write(lab, 'forward.sh', '#!/bin/bash\n' + solutions['forward.sh'] + 'id -u > /home/learner/workspace/io-validator-uid.txt\n')
        lab.expect([1, 2, 3, 4, 5], 'I/O scripts run as learner')
        lab.solve('test "$(cat io-validator-uid.txt)" = "$(id -u)"; test "$(id -u)" != 0')
        write(lab, 'forward.sh', '#!/bin/bash\n' + solutions['forward.sh'])
        lab.expect([1, 2, 3, 4, 5], 'repeat I/O validation stable')
    with Lab(slug, challenge=True, course='Shell-Scripting') as lab:
        dispatch = 'printf \'%s\\n\' "$1" >&2\nshift\n/opt/io-practice/show-args.sh "$@"\n'
        record = 'IFS= read -r first || exit 1\nIFS= read -r second || exit 1\nprintf \'%s\\n\' "$first" "$second"\n'
        report = 'cat < "$1"\nprintf \'%s\\n\' \'report complete\' >&2\n'
        write(lab, 'dispatch.sh', '#!/bin/bash\n' + dispatch)
        lab.expect([1], 'challenge forwards remaining arguments')
        write(lab, 'record.sh', '#!/bin/bash\n' + record)
        lab.expect([1, 2], 'challenge accepts two complete lines only')
        write(lab, 'report.sh', '#!/bin/bash\n' + report)
        lab.expect([1, 2, 3], 'I/O challenge complete')
        write(lab, 'dispatch.sh', '#!/bin/bash\n' + dispatch.replace('shift\n', ''))
        lab.expect([2, 3], 'challenge must consume its leading label')
        write(lab, 'dispatch.sh', '#!/bin/bash\n' + dispatch)
        write(lab, 'record.sh', '#!/bin/bash\nIFS= read -r first || exit 1\nprintf \'%s\\n\' "$first"\nIFS= read -r second || exit 1\nprintf \'%s\\n\' "$second"\n')
        lab.expect([1, 3], 'incomplete record must not leak partial stdout')
        write(lab, 'record.sh', '#!/bin/bash\n' + record)
        write(lab, 'report.sh', '#!/bin/bash\n' + report.replace(' >&2',''))
        lab.expect([1, 2], 'challenge diagnostic must use stderr')
        write(lab, 'report.sh', '#!/bin/bash\n' + report)
        lab.expect([1, 2, 3], 'repeat I/O challenge stable')



def conditions():
    slug = 'lesson-4-conditions-decisions'
    invalid = 'printf "%s\\n" "invalid arguments" >&2; exit 2'
    count = 'if [[ $# -ne 1 ]]; then ' + invalid + '; fi\n'
    solutions = {
        'name.sh': 'if [[ $# -eq 1 && -n "$1" ]]; then echo accepted; else echo "invalid name" >&2; exit 2; fi\n',
        'path.sh': count + 'if [[ -L "$1" ]]; then echo link; elif [[ -d "$1" ]]; then echo directory; elif [[ -f "$1" ]]; then echo file; elif [[ ! -e "$1" ]]; then echo missing; else echo other; fi\n',
        'action.sh': 'if [[ $# -ne 1 ]]; then echo "invalid action" >&2; exit 2; fi\ncase "$1" in start) echo starting;; stop) echo stopping;; status) echo checking;; *) echo "invalid action" >&2; exit 2;; esac\n',
        'level.sh': 'if [[ $# -ne 1 || ! "$1" =~ ^(0|[1-9][0-9]?|100)$ ]]; then echo "invalid level" >&2; exit 2; fi\nif [[ "$1" -lt 70 ]]; then echo low; elif [[ "$1" -lt 90 ]]; then echo warning; else echo high; fi\n',
        'health.sh': count + 'if /opt/condition-practice/probe.sh "$1"; then echo ready; else echo unavailable >&2; exit 1; fi\n',
    }
    with Lab(slug, course='Shell-Scripting') as lab:
        for i, (name, body) in enumerate(solutions.items(), 1):
            write(lab, name, '#!/bin/bash\n'+body)
            lab.expect(list(range(1, i+1)), 'independent decision task '+str(i))
        failures = [
            ('name.sh', 'echo accepted\n', 'missing and empty names rejected'),
            ('path.sh', solutions['path.sh'].replace('-L "$1"','-e "$1"'), 'link identity differs from existence'),
            ('action.sh', solutions['action.sh'].replace('start)', 'start*)'), 'actions match literally'),
            ('level.sh', solutions['level.sh'].replace('-lt 70','-le 70'), 'threshold 70 belongs to warning'),
            ('level.sh', solutions['level.sh'].replace('-lt 90','-le 90'), 'threshold 90 belongs to high'),
            ('level.sh', solutions['level.sh'].replace('^(0|[1-9][0-9]?|100)$','^[0-9]+$'), 'noncanonical and out of range levels rejected'),
            ('health.sh', count + 'echo ready\n', 'probe failure must affect result'),
            ('health.sh', solutions['health.sh'].replace('exit 1','exit 0'), 'unavailable returns failure'),
            ('name.sh','sleep 30\n','decision timeout bounded'),
        ]
        for name, body, label in failures:
            write(lab,name,'#!/bin/bash\n'+body)
            lab.expect([i for i,key in enumerate(solutions,1) if key!=name], label)
            write(lab,name,'#!/bin/bash\n'+solutions[name])
        lab.solve('chmod u-x action.sh')
        lab.expect([1,2,4,5], 'decision script execute permission required')
        lab.solve('chmod u+x action.sh')
        lab.expect([1,2,3,4,5], 'repeat decisions stable')
    with Lab(slug,challenge=True,course='Shell-Scripting') as lab:
        gate='if [[ $# -ne 2 ]]; then '+invalid+'; fi\nif [[ ( "$1" == admin || "$1" == operator ) && "$2" == enabled ]]; then echo allow; else echo deny >&2; exit 1; fi\n'
        inspect=count+'if [[ -f "$1" && -r "$1" && -s "$1" ]]; then echo usable; else echo rejected >&2; exit 1; fi\n'
        route=count+'case "$1" in *.log) echo log;; *.conf) echo config;; *) echo other;; esac\n'
        for i,(name,body) in enumerate([('gate.sh',gate),('inspect.sh',inspect),('route.sh',route)],1):
            write(lab,name,'#!/bin/bash\n'+body)
            lab.expect(list(range(1,i+1)), 'decision challenge task '+str(i))
        write(lab,'gate.sh','#!/bin/bash\n'+gate.replace('&& "$2" == enabled','|| "$2" == enabled'))
        lab.expect([2,3], 'access requires role and enabled state')
        write(lab,'gate.sh','#!/bin/bash\n'+gate)
        write(lab,'inspect.sh','#!/bin/bash\n'+inspect.replace(' && -r "$1"',''))
        lab.expect([1,3], 'unreadable regular file rejected as learner')
        write(lab,'inspect.sh','#!/bin/bash\n'+inspect.replace(' && -s "$1"',''))
        lab.expect([1,3], 'empty readable file rejected')
        write(lab,'inspect.sh','#!/bin/bash\n'+inspect)
        write(lab,'route.sh','#!/bin/bash\n'+route.replace('*.log)', '*.log*)'))
        lab.expect([1,2], 'suffix must end the filename')
        write(lab,'route.sh','#!/bin/bash\n'+route)
        lab.expect([1,2,3], 'repeat decision challenge stable')



def arithmetic_loops():
    slug = 'lesson-5-arithmetic-loops'
    invalid = 'printf "%s\\n" "invalid input" >&2; exit 2'
    calc_guard = 'if [[ $# -ne 2 || ! "$1" =~ ^(0|[1-9][0-9]?)$ || ! "$2" =~ ^[1-9][0-9]?$ ]]; then '+invalid+'; fi\n'
    total_guard = 'if [[ $# -ne 1 || ! "$1" =~ ^(0|[1-9]|1[0-9]|20)$ ]]; then '+invalid+'; fi\n'
    down_guard = 'if [[ $# -ne 1 || ! "$1" =~ ^(0|[1-9]|10)$ ]]; then '+invalid+'; fi\n'
    retry_guard = 'if [[ $# -ne 2 || ! "$1" =~ ^[1-5]$ || ! "$2" =~ ^[1-6]$ ]]; then '+invalid+'; fi\n'
    no_args = 'if [[ $# -ne 0 ]]; then '+invalid+'; fi\n'
    solutions = {
        'calculate.sh': calc_guard + 'printf "%s\\n" "$(( $1 + $2 ))" "$(( $1 / $2 ))" "$(( $1 % $2 ))"\n',
        'enumerate.sh': 'index=0\nfor item in "$@"; do\nindex=$((index + 1))\nprintf "%s=<%s>\\n" "$index" "$item"\ndone\nexit 0\n',
        'total.sh': total_guard + 'total=0\nfor ((i=1; i<=$1; i++)); do total=$((total + i)); done\nprintf "%s\\n" "$total"\n',
        'countdown.sh': down_guard + 'left=$1\nwhile ((left >= 0)); do printf "%s\\n" "$left"; left=$((left - 1)); done\nprintf "%s\\n" done\n',
        'records.sh': no_args + 'count=0\nwhile IFS= read -r line || [[ -n "$line" ]]; do count=$((count + 1)); done\nprintf "%s\\n" "$count"\n',
        'retry.sh': retry_guard + 'attempt=1\nwhile ((attempt <= $1)); do\nprintf "attempt=%s\\n" "$attempt"\nif /opt/loop-practice/probe.sh "$attempt" "$2"; then echo ready; exit 0; fi\nattempt=$((attempt + 1))\ndone\necho exhausted >&2\nexit 1\n',
    }
    with Lab(slug, course='Shell-Scripting') as lab:
        for i,(name,body) in enumerate(solutions.items(),1):
            write(lab,name,'#!/bin/bash\n'+body)
            lab.expect(list(range(1,i+1)), 'independent arithmetic task '+str(i))
        failures = [
            ('calculate.sh', solutions['calculate.sh'].replace('$1 % $2','$1 / $2'), 'remainder differs from quotient'),
            ('calculate.sh', solutions['calculate.sh'].replace('^[1-9][0-9]?$','^(0|[1-9][0-9]?)$'), 'zero divisor rejected before calculation'),
            ('calculate.sh', solutions['calculate.sh'].replace('^(0|[1-9][0-9]?)$','^[0-9]+$'), 'canonical bounded numeric input required'),
            ('enumerate.sh', solutions['enumerate.sh'].replace('in "$@"','in $@'), 'argument boundaries preserved'),
            ('total.sh', solutions['total.sh'].replace('i<=$1','i<$1'), 'inclusive summation boundary'),
            ('total.sh', solutions['total.sh']+'((total))\n', 'zero total must still succeed'),
            ('countdown.sh', solutions['countdown.sh'].replace('left >= 0','left > 0'), 'countdown includes zero'),
            ('records.sh', solutions['records.sh'].replace(' || [[ -n "$line" ]]',''), 'unterminated final record counted'),
            ('records.sh', no_args+'count=0\ncat | while IFS= read -r line || [[ -n "$line" ]]; do count=$((count+1)); done\nprintf "%s\\n" "$count"\n', 'pipeline subshell cannot hold parent total'),
            ('retry.sh', solutions['retry.sh'].replace('attempt <= $1','attempt < $1'), 'last allowed attempt is tried'),
            ('retry.sh', solutions['retry.sh'].replace('attempt <= $1','attempt <= $1 + 1'), 'retry never exceeds limit'),
            ('retry.sh', solutions['retry.sh'].replace('echo ready; exit 0','echo ready'), 'retry stops on first success'),
            ('total.sh','while :; do :; done\n','infinite loop bounded'),
        ]
        for name,body,label in failures:
            write(lab,name,'#!/bin/bash\n'+body)
            lab.expect([i for i,key in enumerate(solutions,1) if key!=name],label)
            write(lab,name,'#!/bin/bash\n'+solutions[name])
        lab.solve('chmod u-x enumerate.sh')
        lab.expect([1,3,4,5,6], 'loop scripts require executable permission')
        lab.solve('chmod u+x enumerate.sh')
        write(lab,'calculate.sh','#!/bin/bash\n'+solutions['calculate.sh']+'id -u > /home/learner/workspace/loop-validator-uid.txt\n')
        lab.expect([1,2,3,4,5,6], 'loop scripts execute as learner')
        lab.solve('test "$(cat loop-validator-uid.txt)" = "$(id -u)"; test "$(id -u)" != 0')
        write(lab,'calculate.sh','#!/bin/bash\n'+solutions['calculate.sh'])
        lab.expect([1,2,3,4,5,6], 'repeat arithmetic validation stable')
    with Lab(slug,challenge=True,course='Shell-Scripting') as lab:
        sum_args='total=0\nfor value in "$@"; do\nif [[ ! "$value" =~ ^(0|[1-9][0-9]?)$ ]]; then '+invalid+'; fi\ntotal=$((total + value))\ndone\nprintf "%s\\n" "$total"\n'
        filter_records=no_args+'count=0\nwhile IFS= read -r line || [[ -n "$line" ]]; do\n[[ "$line" == STOP ]] && break\n[[ -z "$line" ]] && continue\nprintf "%s\\n" "$line"\ncount=$((count + 1))\ndone\nprintf "count=%s\\n" "$count"\n'
        grid='if [[ $# -ne 2 || ! "$1" =~ ^[1-5]$ || ! "$2" =~ ^[1-5]$ ]]; then '+invalid+'; fi\nfor ((row=1;row<=$1;row++)); do\nfor ((col=1;col<=$2;col++)); do\nprintf "%sx%s=%s\\n" "$row" "$col" "$((row * col))"\ndone\ndone\nexit 0\n'
        for i,(name,body) in enumerate([('sum-args.sh',sum_args),('filter.sh',filter_records),('grid.sh',grid)],1):
            write(lab,name,'#!/bin/bash\n'+body)
            lab.expect(list(range(1,i+1)), 'loop challenge task '+str(i))
        write(lab,'sum-args.sh','#!/bin/bash\n'+sum_args.replace('total=$((total + value))','total=$((total + value))\nprintf "%s\\n" "$total"'))
        lab.expect([2,3], 'challenge rejects partial totals')
        write(lab,'sum-args.sh','#!/bin/bash\n'+sum_args)
        write(lab,'filter.sh','#!/bin/bash\n'+filter_records.replace('&& break','&& continue'))
        lab.expect([1,3], 'sentinel stops later records')
        write(lab,'filter.sh','#!/bin/bash\n'+filter_records.replace('[[ -z "$line" ]] && continue',''))
        lab.expect([1,3], 'blank records skipped')
        write(lab,'filter.sh','#!/bin/bash\n'+filter_records)
        write(lab,'grid.sh','#!/bin/bash\n'+grid.replace('col=1;col<=$2','col=2;col<=$2'))
        lab.expect([1,2], 'inner loop starts at one for every row')
        write(lab,'grid.sh','#!/bin/bash\n'+grid)
        lab.expect([1,2,3], 'repeat loop challenge stable')



def functions_organization():
    slug = 'lesson-6-functions-organization'
    definitions = {
        'greet_name': 'greet_name() {\nif [[ $# -ne 1 || -z "$1" ]]; then echo "invalid name" >&2; return 2; fi\nprintf "Hello, %s!\\n" "$1"\n}\n',
        'is_port': 'is_port() {\n[[ $# -eq 1 && "$1" =~ ^[1-9][0-9]{0,4}$ ]] || return 1\n[[ "$1" -le 65535 ]]\n}\n',
        'sum_values': 'sum_values() {\nlocal total=0 value\nfor value in "$@"; do\nif [[ ! "$value" =~ ^(0|[1-9][0-9]?)$ ]]; then echo "invalid number" >&2; return 2; fi\ntotal=$((total + value))\ndone\nprintf "%s\\n" "$total"\n}\n',
        'render_tag': 'render_tag() {\nif [[ $# -ne 1 ]]; then echo "invalid arguments" >&2; return 2; fi\nlocal label="${1}_tag"\nprintf "%s\\n" "$label"\n}\n',
    }
    main = '''#!/bin/bash
main() {
    local script_dir
    script_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P) || return 1
    source "$script_dir/functions.sh" || return 1
    if [[ $# -eq 0 ]]; then echo 'usage error' >&2; return 2; fi
    local action=$1
    shift
    case "$action" in
        greet) greet_name "$@" ;;
        port) is_port "$@" ;;
        sum) sum_values "$@" ;;
        tag) render_tag "$@" ;;
        *) echo 'usage error' >&2; return 2 ;;
    esac
}
if [[ "${BASH_SOURCE[0]}" == "$0" ]]; then
    main "$@"
fi
'''
    library = '#!/bin/bash\n' + ''.join(definitions.values())
    with Lab(slug, course='Shell-Scripting') as lab:
        partial = '#!/bin/bash\n'
        for i, body in enumerate(definitions.values(), 1):
            partial += body
            write(lab, 'functions.sh', partial, executable=False)
            lab.expect(list(range(1,i+1)), 'independent function '+str(i))
        write(lab,'app.sh',main)
        lab.expect([1,2,3,4,5], 'library and source-safe application complete')
        write(lab,'functions.sh',library.replace('return 2','exit 2'),executable=False)
        lab.expect([2,5], 'function failures must return to their caller')
        write(lab,'functions.sh',library.replace('local label=', 'label='),executable=False)
        lab.expect([1,2,3,5], 'scratch label must not overwrite caller')
        write(lab,'functions.sh',library.replace('-le 65535','-lt 65535'),executable=False)
        lab.expect([1,3,4], 'port upper boundary is inclusive')
        write(lab,'functions.sh',library.replace('total=$((total + value))','total=$((total + value))\nprintf "%s\\n" "$total"'),executable=False)
        lab.expect([1,2,4], 'sum emits one result without partial output')
        write(lab,'functions.sh',library+'echo loaded\n',executable=False)
        lab.expect([], 'source-time output rejected')
        write(lab,'functions.sh','#!/bin/bash\nexit 0\n'+library.split('\n',1)[1],executable=False)
        lab.expect([], 'library must not terminate its source caller')
        write(lab,'functions.sh',library,executable=False)
        write(lab,'app.sh',main.replace('source "$script_dir/functions.sh"','source ./functions.sh'))
        lab.expect([1,2,3,4], 'application must resolve sibling from its own location')
        write(lab,'app.sh',main.replace('source "$script_dir/functions.sh"','source /home/learner/workspace/functions.sh'))
        lab.expect([1,2,3,4], 'absolute workspace dependency rejected by relocated library test')
        write(lab,'app.sh',main.replace('main "$@"\nfi','main "$@"\nfi\necho finished'))
        lab.expect([1,2,3,4], 'application must remain quiet when sourced')
        write(lab,'app.sh',main.replace('sum_values "$@"','sum_values "$*"'))
        lab.expect([1,2,3,4], 'dispatch preserves zero and multiple arguments')
        write(lab,'app.sh',main.replace('port) is_port "$@" ;;','port) is_port "$@"; return 0 ;;'))
        lab.expect([1,2,3,4], 'dispatch preserves predicate failure status')
        write(lab,'app.sh',main)
        write(lab,'functions.sh',library.replace('greet_name() {','greet_name() {\nid -u > /home/learner/workspace/function-validator-uid.txt'),executable=False)
        lab.expect([1,2,3,4,5], 'source and function execution use learner identity')
        lab.solve('test "$(cat function-validator-uid.txt)" = "$(id -u)"; test "$(id -u)" != 0')
        write(lab,'functions.sh',library,executable=False)
        lab.solve('chmod u-x app.sh')
        lab.expect([1,2,3,4], 'entry point needs execute permission')
        lab.solve('chmod u+x app.sh')
        lab.expect([1,2,3,4,5], 'repeat library and app validation stable')
    row='render_row() {\nif [[ $# -ne 2 || -z "$1" ]]; then echo "invalid row" >&2; return 2; fi\nprintf "%s=%s\\n" "$1" "$2"\n}\n'
    predicate='valid_level() {\n[[ $# -eq 1 && "$1" =~ ^(0|[1-9][0-9]?|100)$ ]]\n}\n'
    report='''#!/bin/bash
main() {
    local script_dir
    script_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P) || return 1
    source "$script_dir/report-lib.sh" || return 1
    if [[ $# -ne 2 ]]; then echo 'usage error' >&2; return 2; fi
    if [[ -z "$1" ]]; then echo 'invalid name' >&2; return 2; fi
    if ! valid_level "$2"; then echo 'invalid level' >&2; return 2; fi
    render_row name "$1" || return "$?"
    render_row level "$2"
}
if [[ "${BASH_SOURCE[0]}" == "$0" ]]; then
    main "$@"
fi
'''
    report_lib='#!/bin/bash\n'+row+predicate
    with Lab(slug,challenge=True,course='Shell-Scripting') as lab:
        write(lab,'report-lib.sh','#!/bin/bash\n'+row,executable=False)
        lab.expect([1], 'report formatter independent')
        write(lab,'report-lib.sh',report_lib,executable=False)
        lab.expect([1,2], 'report predicate independent')
        write(lab,'report.sh',report)
        lab.expect([1,2,3], 'report application complete')
        write(lab,'report-lib.sh',report_lib.replace('|100',''),executable=False)
        lab.expect([1], 'level 100 is accepted by predicate and app')
        write(lab,'report-lib.sh',report_lib,executable=False)
        write(lab,'report.sh',report.replace('render_row name "$1" || return "$?"','printf "name=%s\\n" "$1"').replace('render_row level "$2"','printf "level=%s\\n" "$2"'))
        lab.expect([1,2], 'report delegates formatting to its sibling library')
        write(lab,'report.sh',report.replace('if ! valid_level "$2";', 'if false;'))
        lab.expect([1,2], 'report uses its predicate before emitting results')
        write(lab,'report.sh',report)
        write(lab,'report-lib.sh',report_lib+'cd /tmp\n',executable=False)
        lab.expect([], 'sourcing must preserve caller directory')
        write(lab,'report-lib.sh',report_lib,executable=False)
        lab.expect([1,2,3], 'repeat report validation stable')



def strings_arrays_patterns():
    slug = 'lesson-7-strings-arrays-patterns'
    invalid = 'echo "invalid arguments" >&2; exit 2'
    one = 'if [[ $# -ne 1 ]]; then '+invalid+'; fi\n'
    solutions = {
        'text.sh': one+'value=$1\nprintf "%s\\n" "${#value}" "${value:0:3}" "${value,,}" "${value^^}" "${value// /_}"\n',
        'parts.sh': one+'value=$1\nprintf "%s\\n" "${value#*/}" "${value##*/}" "${value%.*}" "${value%%.*}"\n',
        'list.sh': 'items=("$@")\nitems+=(complete)\nprintf "%s\\n" "${#items[@]}"\nfor index in "${!items[@]}"; do printf "%s=<%s>\\n" "$index" "${items[index]}"; done\n',
        'lookup.sh': one+'declare -A ports=([frontend]=8080 [worker]=9090 [cache]=6379 [admin]="")\nkey=$1\nif [[ -n "$key" && ${ports[$key]+present} ]]; then printf "%s\\n" "${ports[$key]}"; else echo "unknown key" >&2; exit 1; fi\n',
        'match.sh': 'if [[ $# -lt 1 ]]; then '+invalid+'; fi\npattern=$1\nshift\nfor value in "$@"; do if [[ "$value" == $pattern ]]; then printf "%s\\n" "$value"; fi; done\nexit 0\n',
        'release.sh': one+"pattern='^([a-z][a-z0-9]*)-v([0-9]+)\\.([0-9]+)\\.([0-9]+)$'\n"+'if [[ "$1" =~ $pattern ]]; then printf "%s\\n" "${BASH_REMATCH[1]}" "${BASH_REMATCH[2]}" "${BASH_REMATCH[3]}" "${BASH_REMATCH[4]}"; else echo "invalid release" >&2; exit 1; fi\n',
    }
    with Lab(slug, course='Shell-Scripting') as lab:
        for i,(name,body) in enumerate(solutions.items(),1):
            write(lab,name,'#!/bin/bash\n'+body)
            lab.expect(list(range(1,i+1)), 'independent string and array task '+str(i))
        failures = [
            ('text.sh',solutions['text.sh'].replace('${value// /_}','${value/ /_}'),'all literal spaces replaced'),
            ('parts.sh',solutions['parts.sh'].replace('${value##*/}','${value#*/}'),'shortest and longest prefixes differ'),
            ('parts.sh',solutions['parts.sh'].replace('${value%%.*}','${value%.*}'),'shortest and longest suffixes differ'),
            ('list.sh',solutions['list.sh'].replace('items=("$@")','items=($@)'),'array construction preserves empty and space-containing values'),
            ('lookup.sh',solutions['lookup.sh'].replace('${ports[$key]+present}','-n "${ports[$key]}"'),'assigned empty value differs from missing key'),
            ('match.sh',solutions['match.sh'].replace('== $pattern','== "$pattern"'),'pattern match differs from literal comparison'),
            ('match.sh',solutions['match.sh'].replace('in "$@"','in $@'),'matching does not expand filesystem names'),
            ('release.sh',solutions['release.sh'].replace('\\.','.'),'version dots are literal'),
            ('release.sh',solutions['release.sh'].replace("([0-9]+)$'","([0-9]+)'"),'release regex requires end anchor'),
            ('release.sh',solutions['release.sh'].replace('=~ $pattern','=~ "$pattern"'),'regex variable remains an expression'),
            ('text.sh','sleep 30\n','string script timeout bounded'),
        ]
        for name,body,label in failures:
            write(lab,name,'#!/bin/bash\n'+body)
            lab.expect([i for i,key in enumerate(solutions,1) if key!=name],label)
            write(lab,name,'#!/bin/bash\n'+solutions[name])
        write(lab,'text.sh','#!/bin/bash\n'+solutions['text.sh']+'id -u > /home/learner/workspace/array-validator-uid.txt\n')
        lab.expect([1,2,3,4,5,6],'string scripts run as learner')
        lab.solve('test "$(cat array-validator-uid.txt)" = "$(id -u)"; test "$(id -u)" != 0')
        write(lab,'text.sh','#!/bin/bash\n'+solutions['text.sh'])
        lab.solve('chmod u-x list.sh')
        lab.expect([1,2,4,5,6],'array scripts require execute permission')
        lab.solve('chmod u+x list.sh')
        lab.expect([1,2,3,4,5,6],'repeat strings and arrays validation stable')
    manifest='if [[ $# -ne 0 ]]; then '+invalid+'; fi\nmapfile -t records\nprintf "%s\\n" "${#records[@]}"\nfor index in "${!records[@]}"; do printf "%s=<%s>\\n" "$index" "${records[index]}"; done\nexit 0\n'
    counts='''declare -A counts=()
order=()
for name in "$@"; do
    if [[ ! "$name" =~ ^[a-z][a-z0-9_-]*$ ]]; then echo 'invalid name' >&2; exit 2; fi
    if [[ ! ${counts[$name]+present} ]]; then order+=("$name"); fi
    count=${counts[$name]:-0}
    counts["$name"]=$((count + 1))
done
for name in "${order[@]}"; do printf '%s=%s\\n' "$name" "${counts[$name]}"; done
exit 0
'''
    tags='''kept=()
for value in "$@"; do
    value=${value,,}
    value=${value// /_}
    if [[ "$value" == prod_?* ]]; then kept+=("$value"); fi
done
printf '%s\\n' "${#kept[@]}"
for value in "${kept[@]}"; do printf '%s\\n' "$value"; done
exit 0
'''
    with Lab(slug,challenge=True,course='Shell-Scripting') as lab:
        for i,(name,body) in enumerate([('manifest.sh',manifest),('counts.sh',counts),('tags.sh',tags)],1):
            write(lab,name,'#!/bin/bash\n'+body)
            lab.expect(list(range(1,i+1)),'array challenge task '+str(i))
        write(lab,'manifest.sh','#!/bin/bash\n'+manifest.replace('mapfile -t records','records=($(cat))'))
        lab.expect([2,3],'manifest preserves text records instead of splitting words')
        write(lab,'manifest.sh','#!/bin/bash\n'+manifest)
        write(lab,'counts.sh','#!/bin/bash\n'+counts.replace('"${order[@]}"','"${!counts[@]}"'))
        lab.expect([1,3],'counts preserve first-seen order')
        write(lab,'counts.sh','#!/bin/bash\n'+counts.replace('counts["$name"]=$((count + 1))','counts["$name"]=$((count + 1))\nprintf "%s=%s\\n" "$name" "${counts[$name]}"'))
        lab.expect([1,3],'late invalid name produces no partial counts')
        write(lab,'counts.sh','#!/bin/bash\n'+counts)
        write(lab,'tags.sh','#!/bin/bash\n'+tags.replace('prod_?*','prod_*'))
        lab.expect([1,2],'production tag requires a nonempty suffix')
        write(lab,'tags.sh','#!/bin/bash\n'+tags.replace('${value// /_}','${value/ /_}'))
        lab.expect([1,2],'normalization preserves repeated spaces as repeated underscores')
        write(lab,'tags.sh','#!/bin/bash\n'+tags)
        lab.expect([1,2,3],'repeat array challenge stable')


def pipes_redirection():
    slug = 'lesson-8-pipes-redirection-data-flow'
    invalid = "printf '%s\\n' 'invalid arguments' >&2; exit 2"
    one = 'if [[ $# -ne 1 ]]; then ' + invalid + '; fi\n'
    none = 'if [[ $# -ne 0 ]]; then ' + invalid + '; fi\n'
    mode = one + 'case "$1" in ok|fail) ;; *) ' + invalid + ' ;; esac\n'
    producer = '/opt/flow-practice/producer.sh'
    solutions = {
        'streams.sh': one + 'printf "data=<%s>\\n" "$1"\nprintf "%s\\n" received >&2\n',
        'route.sh': one + producer + ' ok > "$1/stdout.txt" 2> "$1/stderr.txt"\n',
        'count.sh': none + '''count=0
while IFS= read -r line || [[ -n "$line" ]]; do
    count=$((count + 1))
done
printf 'records=%s\\n' "$count"
''',
        'pipeline.sh': mode + 'set -o pipefail\n' + producer + ' "$1" | tr "[:lower:]" "[:upper:]"\nstatus=$?\nexit "$status"\n',
        'statuses.sh': mode + producer + ''' "$1" | cat > /dev/null
stages=("${PIPESTATUS[@]}")
printf 'producer=%s consumer=%s\\n' "${stages[0]}" "${stages[1]}"
exit 0
''',
        'template.sh': none + "cat <<'CONFIG'\nhome=$HOME\ncommand=$(id)\npath=C:\\logs\nCONFIG\n",
    }
    with Lab(slug, course='Shell-Scripting') as lab:
        for i, (name, body) in enumerate(solutions.items(), 1):
            write(lab, name, '#!/bin/bash\n' + body)
            lab.expect(list(range(1, i + 1)), 'independent stream task ' + str(i))
        failures = [
            ('streams.sh', solutions['streams.sh'].replace('received >&2', 'received'), 'diagnostics remain separate from data'),
            ('route.sh', solutions['route.sh'].replace('> "$1/stdout.txt"', '>> "$1/stdout.txt"'), 'separate output files are overwritten'),
            ('route.sh', solutions['route.sh'].replace('> "$1/stdout.txt" 2> "$1/stderr.txt"', '2>&1 > "$1/stdout.txt"'), 'redirection order cannot leak diagnostics'),
            ('count.sh', solutions['count.sh'].replace(' || [[ -n "$line" ]]', ''), 'unterminated final record counts'),
            ('count.sh', solutions['count.sh'].replace('while IFS=', 'cat | while IFS='), 'record count survives outside the loop'),
            ('count.sh', solutions['count.sh'].replace('count=$((count + 1))', '[[ -n "$line" ]] && count=$((count + 1))'), 'blank records count'),
            ('pipeline.sh', solutions['pipeline.sh'].replace('set -o pipefail\n', ''), 'producer failure survives successful consumer'),
            ('pipeline.sh', solutions['pipeline.sh'].replace('status=$?', ':\nstatus=$?'), 'pipeline status captured before another command'),
            ('statuses.sh', solutions['statuses.sh'].replace('stages=(', ':\nstages=('), 'stage statuses saved immediately'),
            ('template.sh', solutions['template.sh'].replace("<<'CONFIG'", '<<CONFIG'), 'literal template does not expand expressions'),
            ('count.sh', 'sleep 30\n', 'stream execution bounded'),
        ]
        for name, body, label in failures:
            write(lab, name, '#!/bin/bash\n' + body)
            lab.expect([i for i, key in enumerate(solutions, 1) if key != name], label)
            write(lab, name, '#!/bin/bash\n' + solutions[name])
        lab.solve('chmod u-x route.sh')
        lab.expect([1, 3, 4, 5, 6], 'stream submissions require execute permission')
        lab.solve('chmod u+x route.sh')
        write(lab, 'count.sh', '#!/bin/bash\nid -u > /home/learner/workspace/flow-validator-uid.txt\n' + solutions['count.sh'])
        lab.expect([1, 2, 3, 4, 5, 6], 'stream validators execute as learner')
        lab.solve('test "$(cat flow-validator-uid.txt)" = "$(id -u)"; test "$(id -u)" != 0')
        write(lab, 'count.sh', '#!/bin/bash\n' + solutions['count.sh'])
        lab.solve('mv count.sh count-real.sh; ln -s count-real.sh count.sh')
        lab.expect([1, 2, 4, 5, 6], 'symlink submissions rejected')
        write(lab, 'count.sh', '#!/bin/bash\n' + solutions['count.sh'])
        lab.expect([1, 2, 3, 4, 5, 6], 'repeat stream validation stable')
    two_modes = 'if [[ $# -ne 2 ]]; then ' + invalid + '; fi\ncase "$1" in ok|fail) ;; *) ' + invalid + ' ;; esac\n'
    challenges = {
        'mirror.sh': one + 'tee -- "$1"\n',
        'audit.sh': two_modes + 'set -o pipefail\n' + producer + ' "$1" 2> "$2/errors.txt" | tee -- "$2/data.txt"\nstatus=$?\nexit "$status"\n',
        'combined.sh': two_modes + 'set -o pipefail\n' + producer + ' "$1" 2>&1 | tr "[:lower:]" "[:upper:]" >> "$2"\nstatus=$?\nexit "$status"\n',
    }
    with Lab(slug, challenge=True, course='Shell-Scripting') as lab:
        for i, (name, body) in enumerate(challenges.items(), 1):
            write(lab, name, '#!/bin/bash\n' + body)
            lab.expect(list(range(1, i + 1)), 'stream challenge task ' + str(i))
        failures = [
            ('mirror.sh', challenges['mirror.sh'].replace('tee --', 'tee -a --'), 'mirror overwrites instead of appending'),
            ('mirror.sh', one + 'value=$(cat)\nprintf "%s\\n" "$value" | tee -- "$1"\n', 'mirror preserves exact bytes and trailing newlines'),
            ('audit.sh', challenges['audit.sh'].replace('set -o pipefail\n', ''), 'audit preserves producer failure'),
            ('audit.sh', challenges['audit.sh'].replace('2> "$2/errors.txt"', '2>&1'), 'audit errors do not contaminate data'),
            ('audit.sh', challenges['audit.sh'].replace('tee --', 'tee -a --'), 'audit replaces stale data'),
            ('combined.sh', challenges['combined.sh'].replace(' >> "$2"', ' > "$2"'), 'combined output appends without truncation'),
            ('combined.sh', challenges['combined.sh'].replace(' 2>&1', ''), 'combined diagnostics pass through transformation'),
            ('combined.sh', challenges['combined.sh'].replace('set -o pipefail\n', ''), 'combined logging retains failure'),
            ('combined.sh', ': > "${2:-/tmp/unused-output}"\n' + challenges['combined.sh'], 'invalid mode cannot truncate output files'),
        ]
        for name, body, label in failures:
            write(lab, name, '#!/bin/bash\n' + body)
            lab.expect([i for i, key in enumerate(challenges, 1) if key != name], label)
            write(lab, name, '#!/bin/bash\n' + challenges[name])
        lab.expect([1, 2, 3], 'repeat stream challenge stable')


def finding_files_text():
    slug = 'lesson-9-finding-files-processing-text'
    invalid = "printf '%s\\n' 'invalid arguments' >&2; exit 2"
    def guard(n):
        return 'if [[ $# -ne ' + str(n) + ' ]]; then ' + invalid + '; fi\nexport LC_ALL=C\n'
    solutions = {
        'findlogs.sh': guard(1) + 'set -o pipefail\nfind -P "$1" -type f -name "*.log" -print0 | sort -z\n',
        'literal.sh': guard(1) + 'grep -F -- "$1"\n',
        'fields.sh': guard(0) + 'cut -f1,3\n',
        'unique.sh': guard(0) + 'sort -u\n',
        'frequency.sh': guard(0) + '''set -o pipefail
sort | uniq -c | while read -r count name; do
    printf '%s\t%s\n' "$count" "$name"
done
''',
        'window.sh': guard(0) + 'head -n 3\n',
    }
    with Lab(slug, course='Shell-Scripting') as lab:
        for i, (name, body) in enumerate(solutions.items(), 1):
            write(lab, name, '#!/bin/bash\n' + body)
            lab.expect(list(range(1, i + 1)), 'independent text task ' + str(i))
        failures = [
            ('findlogs.sh', solutions['findlogs.sh'].replace('-print0 | sort -z', '-print | sort'), 'filename newlines preserve NUL boundaries'),
            ('findlogs.sh', solutions['findlogs.sh'].replace('find -P', 'find -L'), 'file search excludes symlinks'),
            ('findlogs.sh', solutions['findlogs.sh'].replace('-type f ', ''), 'log directories do not count as regular files'),
            ('literal.sh', solutions['literal.sh'].replace('grep -F', 'grep'), 'search patterns remain literal'),
            ('literal.sh', solutions['literal.sh'] + 'exit 0\n', 'no-match status remains distinct'),
            ('fields.sh', solutions['fields.sh'].replace('-f1,3', '-f1,2'), 'selected fields match the contract'),
            ('fields.sh', solutions['fields.sh'].replace('cut ', 'cut -s '), 'delimiter-free lines are retained'),
            ('unique.sh', solutions['unique.sh'].replace('sort -u', 'uniq'), 'nonadjacent duplicates are removed'),
            ('frequency.sh', solutions['frequency.sh'].replace('sort | uniq', 'cat | uniq'), 'frequency groups repeated names across input'),
            ('window.sh', guard(0) + 'value=$(head -n 3)\nprintf "%s\\n" "$value"\n', 'window preserves final newline state'),
            ('unique.sh', 'sleep 30\n', 'text validator bounds runtime'),
        ]
        for name, body, label in failures:
            write(lab, name, '#!/bin/bash\n' + body)
            lab.expect([i for i, key in enumerate(solutions, 1) if key != name], label)
            write(lab, name, '#!/bin/bash\n' + solutions[name])
        lab.solve('chmod u-x unique.sh')
        lab.expect([1, 2, 3, 5, 6], 'text submissions require execute permission')
        lab.solve('chmod u+x unique.sh')
        write(lab, 'unique.sh', '#!/bin/bash\nid -u > /home/learner/workspace/text-validator-uid.txt\n' + solutions['unique.sh'])
        lab.expect([1, 2, 3, 4, 5, 6], 'text scripts execute as learner')
        lab.solve('test "$(cat text-validator-uid.txt)" = "$(id -u)"; test "$(id -u)" != 0')
        write(lab, 'unique.sh', '#!/bin/bash\n' + solutions['unique.sh'])
        lab.solve('mv unique.sh unique-real.sh; ln -s unique-real.sh unique.sh')
        lab.expect([1, 2, 3, 5, 6], 'text symlink submissions rejected')
        write(lab, 'unique.sh', '#!/bin/bash\n' + solutions['unique.sh'])
        lab.expect([1, 2, 3, 4, 5, 6], 'repeat text validation stable')
    challenges = {
        'inventory.sh': guard(1) + '''count=0
while IFS= read -r -d '' path; do count=$((count + 1)); done < <(find -P "$1" -type f -print0)
printf 'files=%s\n' "$count"
''',
        'summary.sh': guard(0) + '''info=0; warn=0; error=0
while IFS= read -r line || [[ -n "$line" ]]; do
    case "$line" in
        'INFO '*) info=$((info + 1)) ;;
        'WARN '*) warn=$((warn + 1)) ;;
        'ERROR '*) error=$((error + 1)) ;;
    esac
done
printf 'INFO=%s\nWARN=%s\nERROR=%s\n' "$info" "$warn" "$error"
''',
        'common.sh': guard(2) + 'comm -12 <(sort -u -- "$1") <(sort -u -- "$2")\n',
    }
    with Lab(slug, challenge=True, course='Shell-Scripting') as lab:
        for i, (name, body) in enumerate(challenges.items(), 1):
            write(lab, name, '#!/bin/bash\n' + body)
            lab.expect(list(range(1, i + 1)), 'text challenge task ' + str(i))
        failures = [
            ('inventory.sh', challenges['inventory.sh'].replace("-d '' ", '').replace('-print0', '-print'), 'inventory counts filenames rather than displayed lines'),
            ('inventory.sh', challenges['inventory.sh'].replace('find -P', 'find -L'), 'inventory does not traverse linked directories'),
            ('summary.sh', challenges['summary.sh'].replace("'ERROR '*", "'ERROR'*"), 'severity requires a literal separating space'),
            ('summary.sh', challenges['summary.sh'].replace(' || [[ -n "$line" ]]', ''), 'summary counts unterminated final records'),
            ('common.sh', challenges['common.sh'].replace('sort -u', 'sort'), 'common values have set semantics'),
        ]
        for name, body, label in failures:
            write(lab, name, '#!/bin/bash\n' + body)
            lab.expect([i for i, key in enumerate(challenges, 1) if key != name], label)
            write(lab, name, '#!/bin/bash\n' + challenges[name])
        lab.expect([1, 2, 3], 'repeat text challenge stable')


def sed_stream_editing():
    slug = 'lesson-10-sed-stream-editing'
    invalid = "printf '%s\\n' 'invalid arguments' >&2; exit 2"
    def guard(n):
        return 'if [[ $# -ne ' + str(n) + ' ]]; then ' + invalid + '; fi\nexport LC_ALL=C\n'
    solutions = {
        'upgrade.sh': guard(0) + "sed 's|http://|https://|g'\n",
        'errors.sh': guard(0) + "sed -n '/^ERROR /p'\n",
        'clean.sh': guard(0) + "sed -e '/^[[:blank:]]*$/d' -e '/^[[:blank:]]*#/d'\n",
        'ports.sh': guard(0) + r"sed -En 's/^([a-z][a-z0-9_-]*):([0-9]+)$/\1=\2/p'" + '\n',
        'section.sh': guard(0) + "sed -n '/^BEGIN$/,/^END$/ { /^BEGIN$/d; /^END$/d; p; }'\n",
        'redact.sh': guard(0) + "sed -E 's/token=[^[:space:]]+/token=[REDACTED]/g'\n",
    }
    with Lab(slug, course='Shell-Scripting') as lab:
        for i, (name, body) in enumerate(solutions.items(), 1):
            write(lab, name, '#!/bin/bash\n' + body)
            lab.expect(list(range(1, i + 1)), 'independent sed task ' + str(i))
        failures = [
            ('upgrade.sh', solutions['upgrade.sh'].replace('|g', '|'), 'substitution replaces every occurrence'),
            ('errors.sh', solutions['errors.sh'].replace('sed -n', 'sed'), 'selected records print once'),
            ('errors.sh', solutions['errors.sh'].replace('^ERROR ', 'ERROR'), 'error selection requires exact prefix and space'),
            ('clean.sh', solutions['clean.sh'].replace('[[:blank:]]*#', '#'), 'indented comments are removed'),
            ('ports.sh', solutions['ports.sh'].replace('+)$/', '+)/'), 'port grammar matches the whole record'),
            ('section.sh', solutions['section.sh'].replace(' /^BEGIN$/d; /^END$/d;', ''), 'section markers are excluded'),
            ('redact.sh', solutions['redact.sh'].replace(']]+', ']]*'), 'empty token values stay unchanged'),
            ('redact.sh', solutions['redact.sh'].replace('/g', '/'), 'all tokens are redacted'),
            ('clean.sh', 'sleep 30\n', 'sed execution is bounded'),
        ]
        for name, body, label in failures:
            write(lab, name, '#!/bin/bash\n' + body)
            lab.expect([i for i, key in enumerate(solutions, 1) if key != name], label)
            write(lab, name, '#!/bin/bash\n' + solutions[name])
        lab.solve('chmod u-x clean.sh')
        lab.expect([1, 2, 4, 5, 6], 'sed submissions need execute permission')
        lab.solve('chmod u+x clean.sh')
        write(lab, 'clean.sh', '#!/bin/bash\nid -u > /home/learner/workspace/sed-validator-uid.txt\n' + solutions['clean.sh'])
        lab.expect([1, 2, 3, 4, 5, 6], 'sed scripts execute as learner')
        lab.solve('test "$(cat sed-validator-uid.txt)" = "$(id -u)"; test "$(id -u)" != 0')
        write(lab, 'clean.sh', '#!/bin/bash\n' + solutions['clean.sh'])
        lab.solve('mv clean.sh clean-real.sh; ln -s clean-real.sh clean.sh')
        lab.expect([1, 2, 4, 5, 6], 'symlink sed submissions rejected')
        write(lab, 'clean.sh', '#!/bin/bash\n' + solutions['clean.sh'])
        lab.expect([1, 2, 3, 4, 5, 6], 'repeat sed validation stable')
    challenges = {
        'normalize.sh': guard(0) + r"sed -En 's|^[[:blank:]]*([A-Z_][A-Z0-9_]*)[[:blank:]]*=[[:blank:]]*([A-Za-z0-9._/-]*)[[:blank:]]*$|\1=\2|p'" + '\n',
        'setdest.sh': guard(1) + r'''value=$1
value=${value//\\/\\\\}
value=${value//&/\\&}
value=${value//|/\\|}
sed "s|^DEST=.*$|DEST=$value|"
''',
        'adjacent.sh': guard(0) + r"sed -n '$!N; /^\(.*\)\n\1$/!P; D'" + '\n',
    }
    with Lab(slug, challenge=True, course='Shell-Scripting') as lab:
        for i, (name, body) in enumerate(challenges.items(), 1):
            write(lab, name, '#!/bin/bash\n' + body)
            lab.expect(list(range(1, i + 1)), 'sed challenge task ' + str(i))
        failures = [
            ('normalize.sh', challenges['normalize.sh'].replace('[[:blank:]]*$', '[[:blank:]]*'), 'normalization rejects trailing comments and invalid values'),
            ('setdest.sh', guard(1) + 'sed "s|^DEST=.*$|DEST=$1|"\n', 'replacement values are literal sed data'),
            ('setdest.sh', challenges['setdest.sh'].replace('^DEST=', 'DEST='), 'destination key must begin at record start'),
            ('adjacent.sh', guard(0) + 'sed -n p\n', 'adjacent repeated records collapse'),
            ('adjacent.sh', guard(0) + "sed '/^$/d'\n", 'blank records remain meaningful'),
        ]
        for name, body, label in failures:
            write(lab, name, '#!/bin/bash\n' + body)
            lab.expect([i for i, key in enumerate(challenges, 1) if key != name], label)
            write(lab, name, '#!/bin/bash\n' + challenges[name])
        lab.expect([1, 2, 3], 'repeat sed challenge stable')


def awk_text_reports():
    slug = 'lesson-11-awk-text-reports'
    invalid = "printf '%s\\n' 'invalid arguments' >&2; exit 2"
    def script(program, count=0, options=''):
        return ('#!/bin/bash\nif [[ $# -ne ' + str(count) + ' ]]; then ' + invalid +
                '; fi\nexport LC_ALL=C\nawk ' + options + ' ' + shlex.quote(program) +
                (' "$1" "$2"' if count == 2 else '') + '\n')
    tab = "-F '\\t'"
    programs = {
        'fields.sh': ('BEGIN { OFS="\t" } { print $1, $3 }', tab),
        'slow.sh': ('$2 + 0 >= 100 { print $0 }', tab),
        'stats.sh': (r'''{ v=$1+0; total+=v; if (NR==1 || v>maximum) maximum=v }
END { printf "count=%d\nsum=%d\nmax=%d\naverage=%.2f\n", NR, total, (NR ? maximum : 0), (NR ? total/NR : 0) }''', ''),
        'totals.sh': (r'''{ k=$1; if (!(k in sums)) order[++n]=k; sums[k]+=$2+0 }
END { for(i=1;i<=n;i++) { k=order[i]; printf "%s\t%d\n", k,sums[k] } }''', tab),
        'annotate.sh': (r'{ printf "%d\t%d\t%s\n", NR,NF,$0 }', ''),
        'labels.sh': ('{ label=toupper($0); gsub(/ /,"_",label); print label }', ''),
    }
    solutions = {name: script(program, options=options) for name, (program, options) in programs.items()}
    with Lab(slug, course='Shell-Scripting') as lab:
        for i, (name, body) in enumerate(solutions.items(), 1):
            write(lab, name, body)
            lab.expect(list(range(1, i + 1)), 'independent awk task ' + str(i))
        failures = [
            ('fields.sh', script(programs['fields.sh'][0]), 'tabs preserve empty fields'),
            ('slow.sh', solutions['slow.sh'].replace('>= 100', '> 100'), 'duration threshold includes boundary'),
            ('stats.sh', solutions['stats.sh'].replace('NR==1 || ', ''), 'maximum supports all-negative input'),
            ('stats.sh', solutions['stats.sh'].replace('(NR ? total/NR : 0)', 'total/NR'), 'empty input avoids division by zero'),
            ('totals.sh', solutions['totals.sh'].replace('!(k in sums)', '!sums[k]'), 'zero totals do not duplicate keys'),
            ('annotate.sh', script(r'{ $1=$1; printf "%d\t%d\t%s\n", NR,NF,$0 }'), 'original record spacing is preserved'),
            ('labels.sh', solutions['labels.sh'].replace('gsub(', 'sub('), 'all literal spaces are replaced'),
            ('labels.sh', solutions['labels.sh'].replace('/ /', '/[[:space:]]/'), 'tabs are not converted to underscores'),
            ('labels.sh', '#!/bin/bash\nsleep 30\n', 'awk runtime is bounded'),
        ]
        for name, body, label in failures:
            write(lab, name, body)
            lab.expect([i for i, key in enumerate(solutions, 1) if key != name], label)
            write(lab, name, solutions[name])
        lab.solve('chmod u-x fields.sh')
        lab.expect([2, 3, 4, 5, 6], 'awk scripts require execute permission')
        lab.solve('chmod u+x fields.sh')
        write(lab, 'labels.sh', solutions['labels.sh'].replace('export LC_ALL=C', 'id -u > /home/learner/workspace/awk-validator-uid.txt\nexport LC_ALL=C'))
        lab.expect([1, 2, 3, 4, 5, 6], 'awk scripts execute as learner')
        lab.solve('test "$(cat awk-validator-uid.txt)" = "$(id -u)"; test "$(id -u)" != 0')
        write(lab, 'labels.sh', solutions['labels.sh'])
        lab.solve('mv labels.sh labels-real.sh; ln -s labels-real.sh labels.sh')
        lab.expect([1, 2, 3, 4, 5], 'symlink awk submissions rejected')
        write(lab, 'labels.sh', solutions['labels.sh'])
        lab.expect([1, 2, 3, 4, 5, 6], 'repeat awk validation stable')
    checked = r'''NF!=2 || $1 !~ /^[a-z][a-z0-9_-]*$/ || $2 !~ /^[0-9]+$/ || $2+0>100000 {
    failed=1; print "invalid record" > "/dev/stderr"; exit 2
}
{ total+=$2+0 }
END { if (!failed) printf "total=%d\n", total }'''
    lookup = r'''FILENAME == ARGV[1] { values[$1]=$2; next }
{ k=$1; printf "%s=%s\n", k, (k in values ? values[k] : "UNKNOWN") }'''
    report = r'''{ k=$1; if (!(k in counts)) order[++n]=k; counts[k]++; if($2=="fail") failed[k]++; sums[k]+=$3+0 }
END { for(i=1;i<=n;i++) { k=order[i]; printf "%s\t%d\t%d\t%.2f\n", k,counts[k],failed[k],sums[k]/counts[k] } }'''
    challenges = {'checked.sh': script(checked, options=tab), 'lookup.sh': script(lookup, count=2, options=tab), 'report.sh': script(report, options=tab)}
    with Lab(slug, challenge=True, course='Shell-Scripting') as lab:
        for i, (name, body) in enumerate(challenges.items(), 1):
            write(lab, name, body)
            lab.expect(list(range(1, i + 1)), 'awk challenge task ' + str(i))
        failures = [
            ('checked.sh', challenges['checked.sh'].replace('if (!failed) ', ''), 'END does not publish a failed validation'),
            ('checked.sh', challenges['checked.sh'].replace('$2 !~ /^[0-9]+$/ || ', ''), 'numeric coercion is not validation'),
            ('lookup.sh', challenges['lookup.sh'].replace('FILENAME == ARGV[1]', 'NR == FNR'), 'empty mapping does not swallow requests'),
            ('lookup.sh', challenges['lookup.sh'].replace('k in values ?', 'values[k] ?'), 'lookup preserves existing zero and empty values'),
            ('report.sh', challenges['report.sh'].replace('if($2=="fail") ', ''), 'failed counts exclude successful requests'),
            ('report.sh', challenges['report.sh'].replace('sums[k]/counts[k]', 'sums[k]'), 'averages divide by per-service count'),
        ]
        for name, body, label in failures:
            write(lab, name, body)
            lab.expect([i for i, key in enumerate(challenges, 1) if key != name], label)
            write(lab, name, challenges[name])
        lab.expect([1, 2, 3], 'repeat awk challenge stable')


def command_line_tools():
    slug = 'lesson-12-command-line-tools'
    header = "#!/bin/bash\ninvalid() { printf '%s\\n' 'invalid arguments' >&2; exit 2; }\n"
    def parser(init, spec, branches, finish):
        return header + init + '\nOPTIND=1\nwhile getopts ' + shlex.quote(':' + spec) + ' option; do\ncase "$option" in\n' + branches + '\n*) invalid ;;\nesac\ndone\nshift "$((OPTIND - 1))"\n' + finish + '\n'
    solutions = {
        'flags.sh': parser('verbose=0; dry=0', 'vn', 'v) verbose=1 ;;\nn) dry=1 ;;', '[[ $# -eq 0 ]] || invalid\nprintf "verbose=%s\\ndry_run=%s\\n" "$verbose" "$dry"'),
        'options.sh': parser('environment=dev; replicas=1', 'e:r:', 'e) case "$OPTARG" in dev|stage|prod) environment=$OPTARG ;; *) invalid ;; esac ;;\nr) [[ "$OPTARG" =~ ^[1-5]$ ]] || invalid; replicas=$OPTARG ;;', '[[ $# -eq 0 ]] || invalid\nprintf "environment=%s\\nreplicas=%s\\n" "$environment" "$replicas"'),
        'operands.sh': parser('prefix=item', 'p:', 'p) prefix=$OPTARG ;;', '[[ $# -ge 1 ]] || invalid\nfor item in "$@"; do printf "%s=<%s>\\n" "$prefix" "$item"; done'),
        'help.sh': header + '''[[ $# -eq 1 ]] || invalid
case "$1" in
-h|--help) printf '%s\\n' 'Usage: tool [OPTIONS] ITEM' ;;
--version) printf '%s\\n' 'tool 1.0' ;;
*) invalid ;;
esac
''',
        'repeat.sh': parser('count=1', 'n:', 'n) [[ "$OPTARG" =~ ^[1-3]$ ]] || invalid; count=$OPTARG ;;', '[[ $# -eq 1 ]] || invalid\nfor ((i=0;i<count;i++)); do printf "%s\\n" "$1"; done'),
        'input.sh': parser('source=-', 'f:', 'f) [[ -n "$OPTARG" ]] || invalid; source=$OPTARG ;;', '''[[ $# -eq 0 ]] || invalid
if [[ "$source" == - ]]; then cat; exit $?; fi
if [[ ! -f "$source" || ! -r "$source" ]]; then printf '%s\\n' 'cannot read input' >&2; exit 1; fi
if cat -- "$source" 2>/dev/null; then exit 0; else printf '%s\\n' 'cannot read input' >&2; exit 1; fi'''),
    }
    with Lab(slug, course='Shell-Scripting') as lab:
        for i, (name, body) in enumerate(solutions.items(), 1):
            write(lab, name, body)
            lab.expect(list(range(1, i + 1)), 'independent CLI task ' + str(i))
        failures = [
            ('flags.sh', solutions['flags.sh'].replace('verbose=1 ;;', 'verbose=$((verbose+1)) ;;'), 'repeated flags are idempotent'),
            ('flags.sh', solutions['flags.sh'].replace('[[ $# -eq 0 ]] || invalid', ':'), 'unexpected operands rejected'),
            ('options.sh', solutions['options.sh'].replace('^[1-5]$', '^[0-9]+$'), 'replica values are bounded without leading zeros'),
            ('options.sh', solutions['options.sh'].replace("getopts :e:r:", "getopts e:r:"), 'parser diagnostics remain controlled'),
            ('operands.sh', solutions['operands.sh'].replace('in "$@"', 'in $@'), 'empty and spaced operands preserved'),
            ('operands.sh', solutions['operands.sh'].replace('shift "$((OPTIND - 1))"', ':'), 'consumed options removed before operands'),
            ('help.sh', solutions['help.sh'].replace('[[ $# -eq 1 ]] || invalid', '[[ $# -ge 1 ]] || invalid'), 'help policy rejects extra arguments'),
            ('repeat.sh', solutions['repeat.sh'].replace('^[1-3]$', '^[0-9]+$'), 'every supplied count validated'),
            ('input.sh', solutions['input.sh'].replace('then cat; exit $?;', 'then value=$(cat); printf "%s\\n" "$value"; exit 0;'), 'stdin bytes and trailing newlines preserved'),
            ('flags.sh', '#!/bin/bash\nsleep 30\n', 'CLI execution is bounded'),
        ]
        for name, body, label in failures:
            write(lab, name, body)
            lab.expect([i for i, key in enumerate(solutions, 1) if key != name], label)
            write(lab, name, solutions[name])
        write(lab, 'flags.sh', solutions['flags.sh'].replace('verbose=0;', 'id -u > /home/learner/workspace/cli-validator-uid.txt\nverbose=0;'))
        lab.expect([1, 2, 3, 4, 5, 6], 'CLI submissions execute as learner')
        lab.solve('test "$(cat cli-validator-uid.txt)" = "$(id -u)"; test "$(id -u)" != 0')
        write(lab, 'flags.sh', solutions['flags.sh'])
        lab.solve('chmod u-x flags.sh')
        lab.expect([2, 3, 4, 5, 6], 'CLI scripts require execute permission')
        lab.solve('chmod u+x flags.sh; mv flags.sh real-flags.sh; ln -s real-flags.sh flags.sh')
        lab.expect([2, 3, 4, 5, 6], 'CLI submission symlinks rejected')
        write(lab, 'flags.sh', solutions['flags.sh'])
        lab.expect([1, 2, 3, 4, 5, 6], 'repeat CLI validation stable')
    plan = parser('environment=dev; replicas=1; verbose=0', 'e:r:v', 'e) case "$OPTARG" in dev|prod) environment=$OPTARG ;; *) invalid ;; esac ;;\nr) [[ "$OPTARG" =~ ^[1-3]$ ]] || invalid; replicas=$OPTARG ;;\nv) verbose=1 ;;', '''[[ $# -ge 1 ]] || invalid
for item in "$@"; do [[ "$item" =~ ^[a-z][a-z0-9_-]*$ ]] || invalid; done
printf 'environment=%s\\nreplicas=%s\\nverbose=%s\\n' "$environment" "$replicas" "$verbose"
for item in "$@"; do printf 'service=%s\\n' "$item"; done''')
    plan_branch = parser('environment=dev', 'e:', 'e) case "$OPTARG" in dev|prod) environment=$OPTARG ;; *) invalid ;; esac ;;', '[[ $# -eq 1 ]] || invalid\nprintf "plan=%s\\nname=<%s>\\n" "$environment" "$1"').removeprefix(header)
    dispatch = header + '''[[ $# -ge 1 ]] || invalid
command=$1; shift
case "$command" in
status) [[ $# -eq 1 ]] || invalid; printf 'status=<%s>\\n' "$1" ;;
plan)
''' + plan_branch + '\n;;\n*) invalid ;;\nesac\n'
    required = parser('seen=0; destination=', 'o:', 'o) [[ $seen -eq 0 && -n "$OPTARG" ]] || invalid; seen=1; destination=$OPTARG ;;', '[[ $seen -eq 1 && $# -ge 1 ]] || invalid\nprintf "destination=%s\\n" "$destination"\nfor item in "$@"; do printf "item=<%s>\\n" "$item"; done')
    challenges = {'plan.sh': plan, 'dispatch.sh': dispatch, 'required.sh': required}
    with Lab(slug, challenge=True, course='Shell-Scripting') as lab:
        for i, (name, body) in enumerate(challenges.items(), 1):
            write(lab, name, body)
            lab.expect(list(range(1, i + 1)), 'CLI challenge task ' + str(i))
        failures = [
            ('plan.sh', plan.replace('for item in "$@"; do [[', 'printf "partial\\n"\nfor item in "$@"; do [['), 'invalid service produces no partial plan'),
            ('plan.sh', plan.replace('dev|prod)', 'dev|stage|prod)'), 'plan environment allowlist enforced'),
            ('dispatch.sh', dispatch.replace('command=$1; shift', 'command=$1'), 'dispatch consumes subcommand before parsing'),
            ('required.sh', required.replace('$seen -eq 0 && ', ''), 'duplicate required option rejected'),
            ('required.sh', required.replace('$seen -eq 1 && ', ''), 'required option presence enforced'),
        ]
        for name, body, label in failures:
            write(lab, name, body)
            lab.expect([i for i, key in enumerate(challenges, 1) if key != name], label)
            write(lab, name, challenges[name])
        lab.expect([1, 2, 3], 'repeat CLI challenge stable')


if __name__ == '__main__':
    with same_uid_activity():
        main()
        variables()
        input_output()
        conditions()
        arithmetic_loops()
        functions_organization()
        strings_arrays_patterns()
        pipes_redirection()
        finding_files_text()
        sed_stream_editing()
        awk_text_reports()
        command_line_tools()
    print('Shell Scripting lab checks passed with concurrent same-UID activity.')
