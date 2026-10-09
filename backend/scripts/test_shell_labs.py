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


if __name__ == '__main__':
    with same_uid_activity():
        main()
        variables()
        input_output()
        conditions()
    print('Shell Scripting lab checks passed with concurrent same-UID activity.')
