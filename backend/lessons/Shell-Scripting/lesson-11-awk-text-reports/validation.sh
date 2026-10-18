#!/usr/bin/env bash
set -euo pipefail
exec python3 - <<'PYVALIDATOR'
CHALLENGE = False
TASKS = ['Create executable fields.sh that accepts no arguments and prints fields one '
 'and three of each three-field tab-separated stdin record with a tab between '
 'them, preserving empty fields',
 'Create executable slow.sh that accepts no arguments and prints whole '
 'service-duration records whose numeric duration is at least 100, preserving '
 'their original text',
 'Create executable stats.sh that accepts no arguments and prints count, sum, '
 'max, and average for integer stdin records using the exact four-line report '
 'format in the lesson',
 'Create executable totals.sh that accepts no arguments and sums tab-separated '
 'service amounts, printing service and total separated by a tab in first-seen '
 'service order',
 'Create executable annotate.sh that accepts no arguments and prefixes every '
 'stdin record with its one-based record number and default-whitespace field '
 'count, separated by tabs, preserving the original record text',
 'Create executable labels.sh that accepts no arguments and uppercases each '
 'whole stdin record then replaces every literal space with an underscore '
 'while preserving tabs and other characters']
CASES = {'fields.sh': [([],
                'api\t8080\tready\nworker\t9090\tbusy',
                'api\tready\nworker\tbusy\n',
                '',
                0),
               ([], '\tvalue\t\na b\t\tx y\n', '\t\na b\tx y\n', '', 0),
               ([], '', '', '', 0),
               (['x'], 'must not print\n', '', 'invalid arguments\n', 2)],
 'slow.sh': [([],
              'api\t99\nworker\t100\ncache\t9\napi\t0200\n',
              'worker\t100\napi\t0200\n',
              '',
              0),
             ([], 'z\t1000', 'z\t1000\n', '', 0),
             ([], '', '', '', 0),
             (['x'], 'must not print\n', '', 'invalid arguments\n', 2)],
 'stats.sh': [([], '2\n4\n9', 'count=3\nsum=15\nmax=9\naverage=5.00\n', '', 0),
              ([],
               '-7\n-3\n',
               'count=2\nsum=-10\nmax=-3\naverage=-5.00\n',
               '',
               0),
              ([], '0\n1\n1\n', 'count=3\nsum=2\nmax=1\naverage=0.67\n', '', 0),
              ([], '', 'count=0\nsum=0\nmax=0\naverage=0.00\n', '', 0),
              (['x'], 'must not print\n', '', 'invalid arguments\n', 2)],
 'totals.sh': [([],
                'worker\t0\napi\t10\nworker\t2\ncache\t5\napi\t3',
                'worker\t2\napi\t13\ncache\t5\n',
                '',
                0),
               ([], 'z\t0\nz\t0\na\t008\n', 'z\t0\na\t8\n', '', 0),
               ([], '', '', '', 0),
               (['x'], 'must not print\n', '', 'invalid arguments\n', 2)],
 'annotate.sh': [([],
                  '  a  b \n\n\tx\ty\nlast',
                  '1\t2\t  a  b \n2\t0\t\n3\t2\t\tx\ty\n4\t1\tlast\n',
                  '',
                  0),
                 ([], '', '', '', 0),
                 (['x'], 'must not print\n', '', 'invalid arguments\n', 2)],
 'labels.sh': [([],
                'a  b\nMiXeD\tCase\n50% $HOME\n',
                'A__B\nMIXED\tCASE\n50%_$HOME\n',
                '',
                0),
               ([], '\n x \n', '\n_X_\n', '', 0),
               ([], '', '', '', 0),
               (['x'], 'must not print\n', '', 'invalid arguments\n', 2)]}
from pathlib import Path
import os
import pwd
import resource
import signal
import stat
import subprocess
import tempfile

WORK = Path('/home/learner/workspace')
LEARNER = pwd.getpwnam('learner')


def read_file(name):
    path = WORK / name
    try:
        info = path.lstat()
        if not stat.S_ISREG(info.st_mode) or info.st_uid != LEARNER.pw_uid or not info.st_mode & stat.S_IRUSR:
            return None
        if any(parent.is_symlink() for parent in path.parents) or info.st_size > 32768:
            return None
        return (path.read_bytes(), info.st_mode)
    except OSError:
        return None


def limits():
    resource.setrlimit(resource.RLIMIT_CPU, (2, 2))
    resource.setrlimit(resource.RLIMIT_FSIZE, (65536, 65536))
    # Process counts are bounded by Docker PidsLimit (256) per container.
    # RLIMIT_NPROC counts the UID across containers and can reject valid forks
    # when another lab or the CI runner uses the same numeric learner UID.


def run(command, input_text="", cwd="/opt/awk-practice"):
    # Drop identity before exec; root-owned snapshots cannot be modified by the
    # learner process. File-backed output and limits prevent unbounded capture.
    with tempfile.TemporaryFile() as incoming, tempfile.TemporaryFile() as out, tempfile.TemporaryFile() as err:
        incoming.write(input_text.encode())
        incoming.seek(0)
        process = subprocess.Popen(
            command, stdin=incoming, stdout=out, stderr=err, cwd=cwd,
            user=LEARNER.pw_uid, group=LEARNER.pw_gid, extra_groups=[],
            start_new_session=True, preexec_fn=limits,
            env={'PATH': '/usr/bin:/bin', 'HOME': '/home/learner', 'USER': 'learner', 'LC_ALL': 'C'},
        )
        try:
            result = process.wait(timeout=3)
        except subprocess.TimeoutExpired:
            result = None
        finally:
            # Also stop ordinary background descendants left by a script.
            try:
                os.seteuid(LEARNER.pw_uid)
                os.killpg(process.pid, signal.SIGKILL)
            except ProcessLookupError:
                pass
            finally:
                os.seteuid(0)
            process.wait()
        out.seek(0)
        err.seek(0)
        return result, out.read(65537), err.read(65537)

# Snapshot every submission before executing any of them.
files = {name: read_file(name) for name in CASES}
with tempfile.TemporaryDirectory(prefix='learnops-shell-check-') as directory:
    os.chmod(directory, 0o755)

    def check(name, cases):
        record = files[name]
        if record is None:
            return False
        data, mode = record
        if not data.startswith(b'#!/bin/bash\n') or b'\r' in data or b'\x00' in data or not mode & stat.S_IXUSR:
            return False
        snapshot = Path(directory) / name
        snapshot.write_bytes(data)
        snapshot.chmod(0o555)
        if run(['/bin/bash', '-n', str(snapshot)]) != (0, b'', b''):
            return False
        for args, incoming, stdout, stderr, status in cases:
            if run([str(snapshot), *args], incoming) != (status, stdout.encode(), stderr.encode()):
                return False
        return True

    passed = 0
    for i, (description, (name, cases)) in enumerate(zip(TASKS, CASES.items()), 1):
        try:
            ok = check(name, cases)
        except (OSError, ValueError, subprocess.SubprocessError):
            ok = False
        passed += bool(ok)
        detail = 'Correct' if ok else 'Requirements not met. Check exact output, input edge cases, executable permission, and exit status.'
        print(f'TASK:{"C" if CHALLENGE else "T"}{i}:{description}:{"PASS" if ok else "FAIL"}:{detail}')
    print(('CHALLENGE' if CHALLENGE else 'LAB') + '_STATUS:' + ('COMPLETE' if passed == len(TASKS) else 'INCOMPLETE'))
    raise SystemExit(0 if passed == len(TASKS) else 1)
PYVALIDATOR
