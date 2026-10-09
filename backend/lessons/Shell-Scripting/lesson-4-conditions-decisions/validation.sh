#!/usr/bin/env bash
set -euo pipefail
exec python3 - <<'PYVALIDATOR'
CHALLENGE = False
TASKS = ['Create executable name.sh that accepts exactly one nonempty argument with stdout accepted and '
 'exit 0, otherwise stderr invalid name and exit 2',
 'Create executable path.sh that classifies one path as link, directory, file, missing, or other '
 'in that priority with exit 0; wrong argument count gives stderr invalid arguments and exit 2',
 'Create executable action.sh that maps exactly one start, stop, or status argument to starting, '
 'stopping, or checking with exit 0; otherwise stderr invalid action and exit 2',
 'Create executable level.sh that accepts exactly one canonical decimal integer from 0 to 100 and '
 'prints low below 70, warning from 70 through 89, or high from 90 through 100; invalid input '
 'gives stderr invalid level and exit 2',
 'Create executable health.sh that calls /opt/condition-practice/probe.sh with its one argument '
 'and reports stdout ready with exit 0 for success or stderr unavailable with exit 1 for any '
 'failure; wrong argument count gives stderr invalid arguments and exit 2']
CASES = {'name.sh': [(['alice'], '', 'accepted\n', '', 0),
             (['a b'], '', 'accepted\n', '', 0),
             (['  '], '', 'accepted\n', '', 0),
             (['*'], '', 'accepted\n', '', 0),
             (['$(id)'], '', 'accepted\n', '', 0),
             ([], '', '', 'invalid name\n', 2),
             ([''], '', '', 'invalid name\n', 2),
             (['a', 'b'], '', '', 'invalid name\n', 2)],
 'path.sh': [(['/opt/condition-practice/link'], '', 'link\n', '', 0),
             (['/opt/condition-practice/broken'], '', 'link\n', '', 0),
             (['/opt/condition-practice/directory'], '', 'directory\n', '', 0),
             (['/opt/condition-practice/config file'], '', 'file\n', '', 0),
             (['/opt/condition-practice/empty'], '', 'file\n', '', 0),
             (['/opt/condition-practice/unreadable'], '', 'file\n', '', 0),
             (['/opt/condition-practice/absent'], '', 'missing\n', '', 0),
             (['/opt/condition-practice/pipe'], '', 'other\n', '', 0),
             ([''], '', 'missing\n', '', 0),
             ([], '', '', 'invalid arguments\n', 2),
             (['a', 'b'], '', '', 'invalid arguments\n', 2)],
 'action.sh': [(['start'], '', 'starting\n', '', 0),
               (['stop'], '', 'stopping\n', '', 0),
               (['status'], '', 'checking\n', '', 0),
               ([], '', '', 'invalid action\n', 2),
               ([''], '', '', 'invalid action\n', 2),
               (['START'], '', '', 'invalid action\n', 2),
               (['*'], '', '', 'invalid action\n', 2),
               (['start extra'], '', '', 'invalid action\n', 2),
               (['start', 'stop'], '', '', 'invalid action\n', 2)],
 'level.sh': [(['0'], '', 'low\n', '', 0),
              (['1'], '', 'low\n', '', 0),
              (['9'], '', 'low\n', '', 0),
              (['10'], '', 'low\n', '', 0),
              (['69'], '', 'low\n', '', 0),
              (['70'], '', 'warning\n', '', 0),
              (['71'], '', 'warning\n', '', 0),
              (['89'], '', 'warning\n', '', 0),
              (['90'], '', 'high\n', '', 0),
              (['91'], '', 'high\n', '', 0),
              (['99'], '', 'high\n', '', 0),
              (['100'], '', 'high\n', '', 0),
              ([], '', '', 'invalid level\n', 2),
              ([''], '', '', 'invalid level\n', 2),
              (['101'], '', '', 'invalid level\n', 2),
              (['-1'], '', '', 'invalid level\n', 2),
              (['+1'], '', '', 'invalid level\n', 2),
              (['01'], '', '', 'invalid level\n', 2),
              (['00'], '', '', 'invalid level\n', 2),
              (['08'], '', '', 'invalid level\n', 2),
              ([' 70'], '', '', 'invalid level\n', 2),
              (['70 '], '', '', 'invalid level\n', 2),
              (['7.5'], '', '', 'invalid level\n', 2),
              (['2+3'], '', '', 'invalid level\n', 2),
              (['abc'], '', '', 'invalid level\n', 2),
              (['9999999999999999999999999'], '', '', 'invalid level\n', 2),
              (['70', 'extra'], '', '', 'invalid level\n', 2)],
 'health.sh': [(['ready'], '', 'ready\n', '', 0),
               (['degraded'], '', '', 'unavailable\n', 1),
               (['offline'], '', '', 'unavailable\n', 1),
               ([''], '', '', 'unavailable\n', 1),
               (['*'], '', '', 'unavailable\n', 1),
               ([], '', '', 'invalid arguments\n', 2),
               (['ready', 'extra'], '', '', 'invalid arguments\n', 2)]}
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


def run(command, input_text="", cwd="/opt/condition-practice"):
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
