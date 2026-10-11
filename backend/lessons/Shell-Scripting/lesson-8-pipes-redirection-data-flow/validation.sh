#!/usr/bin/env bash
set -euo pipefail
exec python3 - <<'PYVALIDATOR'
CHALLENGE = False
TASKS = ['Create executable streams.sh that accepts one value, prints data=<value> on stdout and received '
 'on stderr, and exits 0',
 'Create executable route.sh that accepts an existing directory, runs the supplied producer in ok '
 'mode, and overwrites stdout.txt and stderr.txt in that directory with the separate streams '
 'without terminal output',
 'Create executable count.sh that accepts no arguments, counts stdin records including blank and '
 'unterminated records, and prints records=N after the loop',
 'Create executable pipeline.sh that accepts ok or fail, pipes the supplied producer through tr to '
 'uppercase stdout, leaves diagnostics on stderr, and returns the pipeline status with pipefail '
 'enabled',
 'Create executable statuses.sh that accepts ok or fail, pipes the supplied producer into cat with '
 'its stdout discarded, saves both PIPESTATUS values immediately, and prints producer=N consumer=N '
 'while exiting 0',
 'Create executable template.sh that accepts no arguments and uses a quoted here-document to print '
 'the three literal configuration lines specified in the lesson']
CASES = {'streams.sh': [([''], '', 'data=<>\n', 'received\n', 0, {}),
                (['api worker'], '', 'data=<api worker>\n', 'received\n', 0, {}),
                (['*.log'], '', 'data=<*.log>\n', 'received\n', 0, {}),
                (['50% $HOME'], '', 'data=<50% $HOME>\n', 'received\n', 0, {}),
                (['path\\here'], '', 'data=<path\\here>\n', 'received\n', 0, {}),
                (['-n'], '', 'data=<-n>\n', 'received\n', 0, {}),
                ([], '', '', 'invalid arguments\n', 2, {}),
                (['a', 'b'], '', '', 'invalid arguments\n', 2, {})],
 'route.sh': [(['__DIR__'],
               '',
               '',
               '',
               0,
               {'stdout.txt': 'alpha\nbeta\n', 'stderr.txt': 'producer ready\n'}),
              ([], '', '', 'invalid arguments\n', 2, {}),
              (['__DIR__', 'extra'], '', '', 'invalid arguments\n', 2, {})],
 'count.sh': [([], '', 'records=0\n', '', 0, {}),
              ([], '\n', 'records=1\n', '', 0, {}),
              ([], 'a\n\n', 'records=2\n', '', 0, {}),
              ([], 'a\nb', 'records=2\n', '', 0, {}),
              ([], 'x', 'records=1\n', '', 0, {}),
              ([], ' a b \n*.log\npath\\here\n\nlast', 'records=5\n', '', 0, {}),
              (['extra'], '', '', 'invalid arguments\n', 2, {})],
 'pipeline.sh': [(['ok'], '', 'ALPHA\nBETA\n', 'producer ready\n', 0, {}),
                 (['fail'], '', 'PARTIAL\n', 'producer failed\n', 7, {}),
                 ([], '', '', 'invalid arguments\n', 2, {}),
                 (['bad'], '', '', 'invalid arguments\n', 2, {}),
                 (['ok', 'extra'], '', '', 'invalid arguments\n', 2, {})],
 'statuses.sh': [(['ok'], '', 'producer=0 consumer=0\n', 'producer ready\n', 0, {}),
                 (['fail'], '', 'producer=7 consumer=0\n', 'producer failed\n', 0, {}),
                 ([], '', '', 'invalid arguments\n', 2, {}),
                 (['bad'], '', '', 'invalid arguments\n', 2, {}),
                 (['fail', 'extra'], '', '', 'invalid arguments\n', 2, {})],
 'template.sh': [([], '', 'home=$HOME\ncommand=$(id)\npath=C:\\logs\n', '', 0, {}),
                 (['extra'], '', '', 'invalid arguments\n', 2, {})]}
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


def run(command, input_text="", cwd="/opt/flow-practice"):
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
        for number, (args, incoming, stdout, stderr, status, expected_files) in enumerate(cases):
            work = Path(directory) / (name + '-case-' + str(number) + ' with spaces')
            work.mkdir()
            os.chown(work, LEARNER.pw_uid, LEARNER.pw_gid)
            seeds = {key: 'existing\n' for key in ('stdout.txt', 'stderr.txt', 'data.txt', 'errors.txt', 'transcript.txt')}
            for key, value in seeds.items():
                target = work / key
                target.write_text(value)
                os.chown(target, LEARNER.pw_uid, LEARNER.pw_gid)
            actual_args = [str(work) if arg == '__DIR__' else str(work / 'transcript.txt') if arg == '__FILE__' else arg for arg in args]
            if run([str(snapshot), *actual_args], incoming, str(work)) != (status, stdout.encode(), stderr.encode()):
                return False
            # Check all outputs, including unchanged files on invalid arguments.
            for key, expected in {**seeds, **expected_files}.items():
                target = work / key
                info = target.lstat()
                if not stat.S_ISREG(info.st_mode) or info.st_size > 65536 or info.st_uid != LEARNER.pw_uid:
                    return False
                if target.read_bytes() != expected.encode():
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
