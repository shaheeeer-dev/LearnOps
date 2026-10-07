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



if __name__ == '__main__':
    with same_uid_activity():
        main()
    print('Shell Scripting lab checks passed with concurrent same-UID activity.')
