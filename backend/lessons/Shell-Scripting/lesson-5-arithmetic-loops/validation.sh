#!/usr/bin/env bash
set -euo pipefail
exec python3 - <<'PYVALIDATOR'
CHALLENGE = False
TASKS = ['Create executable calculate.sh that accepts numerator 0 through 99 and divisor 1 through 99 and '
 'prints their sum, integer quotient, and remainder on separate lines',
 'Create executable enumerate.sh that prints each argument as index=<value> on its own line with '
 'one-based numbering and preserves empty arguments and spaces; zero arguments produces no output',
 'Create executable total.sh that accepts N from 0 through 20 and prints the sum of integers from '
 '1 through N, with zero producing 0',
 'Create executable countdown.sh that accepts N from 0 through 10 and prints each integer from N '
 'down through 0 followed by done',
 'Create executable records.sh that accepts no arguments and prints the stdin record count '
 'including blank lines and a nonempty final fragment without a newline',
 'Create executable retry.sh that accepts limit 1 through 5 and threshold 1 through 6, prints '
 'attempt=N before each probe from attempt 1, stops at success with stdout ready and exit 0, or '
 'exhausts the limit with stderr exhausted and exit 1']
CASES = {'calculate.sh': [(['0', '1'], '', '1\n0\n0\n', '', 0),
                  (['0', '99'], '', '99\n0\n0\n', '', 0),
                  (['1', '2'], '', '3\n0\n1\n', '', 0),
                  (['17', '4'], '', '21\n4\n1\n', '', 0),
                  (['99', '1'], '', '100\n99\n0\n', '', 0),
                  (['99', '99'], '', '198\n1\n0\n', '', 0),
                  (['98', '9'], '', '107\n10\n8\n', '', 0),
                  ([], '', '', 'invalid input\n', 2),
                  (['1'], '', '', 'invalid input\n', 2),
                  (['1', '2', '3'], '', '', 'invalid input\n', 2),
                  (['100', '1'], '', '', 'invalid input\n', 2),
                  (['1', '100'], '', '', 'invalid input\n', 2),
                  (['1', '0'], '', '', 'invalid input\n', 2),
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
                  (['1', '$(id)'], '', '', 'invalid input\n', 2)],
 'enumerate.sh': [([], '', '', '', 0),
                  ([''], '', '1=<>\n', '', 0),
                  (['one'], '', '1=<one>\n', '', 0),
                  (['a b', '', '*.log', 'a\\b', '50% $HOME'],
                   '',
                   '1=<a b>\n2=<>\n3=<*.log>\n4=<a\\b>\n5=<50% $HOME>\n',
                   '',
                   0),
                  (['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'],
                   '',
                   '1=<0>\n'
                   '2=<1>\n'
                   '3=<2>\n'
                   '4=<3>\n'
                   '5=<4>\n'
                   '6=<5>\n'
                   '7=<6>\n'
                   '8=<7>\n'
                   '9=<8>\n'
                   '10=<9>\n'
                   '11=<10>\n'
                   '12=<11>\n',
                   '',
                   0)],
 'total.sh': [(['0'], '', '0\n', '', 0),
              (['1'], '', '1\n', '', 0),
              (['2'], '', '3\n', '', 0),
              (['3'], '', '6\n', '', 0),
              (['10'], '', '55\n', '', 0),
              (['19'], '', '190\n', '', 0),
              (['20'], '', '210\n', '', 0),
              ([], '', '', 'invalid input\n', 2),
              (['1', '2'], '', '', 'invalid input\n', 2),
              (['21'], '', '', 'invalid input\n', 2),
              ([''], '', '', 'invalid input\n', 2),
              (['-1'], '', '', 'invalid input\n', 2),
              (['+1'], '', '', 'invalid input\n', 2),
              (['00'], '', '', 'invalid input\n', 2),
              (['01'], '', '', 'invalid input\n', 2),
              (['08'], '', '', 'invalid input\n', 2),
              ([' 1'], '', '', 'invalid input\n', 2),
              (['1 '], '', '', 'invalid input\n', 2),
              (['1.5'], '', '', 'invalid input\n', 2),
              (['2+3'], '', '', 'invalid input\n', 2),
              (['abc'], '', '', 'invalid input\n', 2),
              (['9999999999999999999999999'], '', '', 'invalid input\n', 2),
              (['$(id)'], '', '', 'invalid input\n', 2)],
 'countdown.sh': [(['0'], '', '0\ndone\n', '', 0),
                  (['1'], '', '1\n0\ndone\n', '', 0),
                  (['2'], '', '2\n1\n0\ndone\n', '', 0),
                  (['9'], '', '9\n8\n7\n6\n5\n4\n3\n2\n1\n0\ndone\n', '', 0),
                  (['10'], '', '10\n9\n8\n7\n6\n5\n4\n3\n2\n1\n0\ndone\n', '', 0),
                  ([], '', '', 'invalid input\n', 2),
                  (['1', '2'], '', '', 'invalid input\n', 2),
                  (['11'], '', '', 'invalid input\n', 2),
                  ([''], '', '', 'invalid input\n', 2),
                  (['-1'], '', '', 'invalid input\n', 2),
                  (['+1'], '', '', 'invalid input\n', 2),
                  (['00'], '', '', 'invalid input\n', 2),
                  (['01'], '', '', 'invalid input\n', 2),
                  (['08'], '', '', 'invalid input\n', 2),
                  ([' 1'], '', '', 'invalid input\n', 2),
                  (['1 '], '', '', 'invalid input\n', 2),
                  (['1.5'], '', '', 'invalid input\n', 2),
                  (['2+3'], '', '', 'invalid input\n', 2),
                  (['abc'], '', '', 'invalid input\n', 2),
                  (['9999999999999999999999999'], '', '', 'invalid input\n', 2),
                  (['$(id)'], '', '', 'invalid input\n', 2)],
 'records.sh': [([], '', '0\n', '', 0),
                ([], '\n', '1\n', '', 0),
                ([], 'one\n', '1\n', '', 0),
                ([], 'one\ntwo', '2\n', '', 0),
                ([], '  one two  \n\npath\\here\nlast', '4\n', '', 0),
                ([], '\n\n', '2\n', '', 0),
                ([], 'fragment', '1\n', '', 0),
                ([], 'one\n\n', '2\n', '', 0),
                (['extra'], '', '', 'invalid input\n', 2)],
 'retry.sh': [(['1', '1'], '', 'attempt=1\nready\n', '', 0),
              (['1', '2'], '', 'attempt=1\n', 'exhausted\n', 1),
              (['3', '1'], '', 'attempt=1\nready\n', '', 0),
              (['3', '2'], '', 'attempt=1\nattempt=2\nready\n', '', 0),
              (['3', '3'], '', 'attempt=1\nattempt=2\nattempt=3\nready\n', '', 0),
              (['3', '4'], '', 'attempt=1\nattempt=2\nattempt=3\n', 'exhausted\n', 1),
              (['5', '5'],
               '',
               'attempt=1\nattempt=2\nattempt=3\nattempt=4\nattempt=5\nready\n',
               '',
               0),
              (['5', '6'],
               '',
               'attempt=1\nattempt=2\nattempt=3\nattempt=4\nattempt=5\n',
               'exhausted\n',
               1),
              ([], '', '', 'invalid input\n', 2),
              (['1'], '', '', 'invalid input\n', 2),
              (['1', '1', '1'], '', '', 'invalid input\n', 2),
              (['0', '1'], '', '', 'invalid input\n', 2),
              (['6', '1'], '', '', 'invalid input\n', 2),
              (['1', '0'], '', '', 'invalid input\n', 2),
              (['1', '7'], '', '', 'invalid input\n', 2),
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
