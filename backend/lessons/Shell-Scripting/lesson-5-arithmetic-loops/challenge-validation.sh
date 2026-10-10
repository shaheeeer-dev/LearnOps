#!/usr/bin/env bash
set -euo pipefail
exec python3 - <<'PYVALIDATOR'
CHALLENGE = True
TASKS = ['Create executable sum-args.sh that sums any number of canonical decimal arguments from 0 through '
 '99 and prints the total, with no arguments producing 0; reject any invalid value without partial '
 'stdout',
 'Create executable filter.sh that accepts no arguments, reads stdin records including a final '
 'unterminated fragment, skips empty records, stops before an exact STOP record, prints accepted '
 'records unchanged with a newline, and then prints count=N',
 'Create executable grid.sh that accepts rows and columns each from 1 through 5 and prints '
 'rowxcolumn=product for every pair in row-major order, starting both indices at 1']
CASES = {'sum-args.sh': [([], '', '0\n', '', 0),
                 (['0'], '', '0\n', '', 0),
                 (['0', '0'], '', '0\n', '', 0),
                 (['1', '2', '3'], '', '6\n', '', 0),
                 (['99', '99', '0'], '', '198\n', '', 0),
                 (['9', '9', '9', '9', '9', '9', '9', '9', '9', '9', '9', '9'], '', '108\n', '', 0),
                 (['100'], '', '', 'invalid input\n', 2),
                 (['2', '3', '', '4'], '', '', 'invalid input\n', 2),
                 (['2', '3', '-1', '4'], '', '', 'invalid input\n', 2),
                 (['2', '3', '+1', '4'], '', '', 'invalid input\n', 2),
                 (['2', '3', '00', '4'], '', '', 'invalid input\n', 2),
                 (['2', '3', '01', '4'], '', '', 'invalid input\n', 2),
                 (['2', '3', '08', '4'], '', '', 'invalid input\n', 2),
                 (['2', '3', ' 1', '4'], '', '', 'invalid input\n', 2),
                 (['2', '3', '1 ', '4'], '', '', 'invalid input\n', 2),
                 (['2', '3', '1.5', '4'], '', '', 'invalid input\n', 2),
                 (['2', '3', '2+3', '4'], '', '', 'invalid input\n', 2),
                 (['2', '3', 'abc', '4'], '', '', 'invalid input\n', 2),
                 (['2', '3', '9999999999999999999999999', '4'], '', '', 'invalid input\n', 2),
                 (['2', '3', '$(id)', '4'], '', '', 'invalid input\n', 2)],
 'filter.sh': [([], '', 'count=0\n', '', 0),
               ([], '\n', 'count=0\n', '', 0),
               ([], 'STOP\nafter\n', 'count=0\n', '', 0),
               ([], 'one\n\ntwo\nSTOP\nignored', 'one\ntwo\ncount=2\n', '', 0),
               ([],
                '  \n spaced \npath\\here\nlast',
                '  \n spaced \npath\\here\nlast\ncount=4\n',
                '',
                0),
               ([], 'stop\n STOP \nSTOP', 'stop\n STOP \ncount=2\n', '', 0),
               ([], 'one\nSTOP', 'one\ncount=1\n', '', 0),
               ([], '\n\n', 'count=0\n', '', 0),
               ([], '*.log\n50% $HOME\n', '*.log\n50% $HOME\ncount=2\n', '', 0),
               (['extra'], '', '', 'invalid input\n', 2)],
 'grid.sh': [(['1', '1'], '', '1x1=1\n', '', 0),
             (['1', '5'], '', '1x1=1\n1x2=2\n1x3=3\n1x4=4\n1x5=5\n', '', 0),
             (['5', '1'], '', '1x1=1\n2x1=2\n3x1=3\n4x1=4\n5x1=5\n', '', 0),
             (['2', '3'], '', '1x1=1\n1x2=2\n1x3=3\n2x1=2\n2x2=4\n2x3=6\n', '', 0),
             (['3', '2'], '', '1x1=1\n1x2=2\n2x1=2\n2x2=4\n3x1=3\n3x2=6\n', '', 0),
             (['5', '5'],
              '',
              '1x1=1\n'
              '1x2=2\n'
              '1x3=3\n'
              '1x4=4\n'
              '1x5=5\n'
              '2x1=2\n'
              '2x2=4\n'
              '2x3=6\n'
              '2x4=8\n'
              '2x5=10\n'
              '3x1=3\n'
              '3x2=6\n'
              '3x3=9\n'
              '3x4=12\n'
              '3x5=15\n'
              '4x1=4\n'
              '4x2=8\n'
              '4x3=12\n'
              '4x4=16\n'
              '4x5=20\n'
              '5x1=5\n'
              '5x2=10\n'
              '5x3=15\n'
              '5x4=20\n'
              '5x5=25\n',
              '',
              0),
             ([], '', '', 'invalid input\n', 2),
             (['1'], '', '', 'invalid input\n', 2),
             (['1', '2', '3'], '', '', 'invalid input\n', 2),
             (['0', '1'], '', '', 'invalid input\n', 2),
             (['1', '0'], '', '', 'invalid input\n', 2),
             (['6', '1'], '', '', 'invalid input\n', 2),
             (['1', '6'], '', '', 'invalid input\n', 2),
             (['', '1'], '', '', 'invalid input\n', 2),
             (['-1', '1'], '', '', 'invalid input\n', 2),
             (['+1', '1'], '', '', 'invalid input\n', 2),
             (['00', '1'], '', '', 'invalid input\n', 2),
             (['01', '1'], '', '', 'invalid input\n', 2),
             (['08', '1'], '', '', 'invalid input\n', 2),
             ([' 1', '1'], '', '', 'invalid input\n', 2),
             (['1 ', '1'], '', '', 'invalid input\n', 2),
             (['1.5', '1'], '', '', 'invalid input\n', 2),
             (['2+3', '1'], '', '', 'invalid input\n', 2),
             (['abc', '1'], '', '', 'invalid input\n', 2),
             (['9999999999999999999999999', '1'], '', '', 'invalid input\n', 2),
             (['$(id)', '1'], '', '', 'invalid input\n', 2),
             (['1', ''], '', '', 'invalid input\n', 2),
             (['1', '-1'], '', '', 'invalid input\n', 2),
             (['1', '+1'], '', '', 'invalid input\n', 2),
             (['1', '00'], '', '', 'invalid input\n', 2),
             (['1', '01'], '', '', 'invalid input\n', 2),
             (['1', '08'], '', '', 'invalid input\n', 2),
             (['1', ' 1'], '', '', 'invalid input\n', 2),
             (['1', '1 '], '', '', 'invalid input\n', 2),
             (['1', '1.5'], '', '', 'invalid input\n', 2),
             (['1', '2+3'], '', '', 'invalid input\n', 2),
             (['1', 'abc'], '', '', 'invalid input\n', 2),
             (['1', '9999999999999999999999999'], '', '', 'invalid input\n', 2),
             (['1', '$(id)'], '', '', 'invalid input\n', 2)]}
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


def run(command, input_text="", cwd="/opt/loop-practice"):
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
