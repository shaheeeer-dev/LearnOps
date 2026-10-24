#!/usr/bin/env bash
set -euo pipefail
exec python3 - <<'PYVALIDATOR'
CHALLENGE = True
TASKS = ['Create executable plan.sh that parses environment, replicas, and verbose '
 'options, validates every service before output, and prints the specified '
 'plan without deploying anything',
 'Create executable dispatch.sh supporting status NAME and plan with an '
 'optional -e environment and exactly one NAME using separate subcommand '
 'grammars',
 'Create executable required.sh that requires exactly one nonempty -o '
 'destination and at least one operand, rejects repeated -o, and prints the '
 'destination and items without writing files']
CASES = {'plan.sh': [(['api'],
              '',
              'environment=dev\nreplicas=1\nverbose=0\nservice=api\n',
              '',
              0),
             (['-veprod', '-r2', 'api', 'worker', 'api'],
              '',
              'environment=prod\n'
              'replicas=2\n'
              'verbose=1\n'
              'service=api\n'
              'service=worker\n'
              'service=api\n',
              '',
              0),
             (['-r3', '-r1', '--', 'z'],
              '',
              'environment=dev\nreplicas=1\nverbose=0\nservice=z\n',
              '',
              0),
             ([], '', '', 'invalid arguments\n', 2),
             (['-e'], '', '', 'invalid arguments\n', 2),
             (['-e', 'stage', 'api'], '', '', 'invalid arguments\n', 2),
             (['api', 'BAD'], '', '', 'invalid arguments\n', 2),
             (['api', ''], '', '', 'invalid arguments\n', 2),
             (['api', '-v'], '', '', 'invalid arguments\n', 2),
             (['-r4', 'api'], '', '', 'invalid arguments\n', 2),
             (['-r4', '-r1', 'api'], '', '', 'invalid arguments\n', 2),
             (['--', '-api'], '', '', 'invalid arguments\n', 2),
             (['-x', 'api'], '', '', 'invalid arguments\n', 2)],
 'dispatch.sh': [(['status', 'a b'], '', 'status=<a b>\n', '', 0),
                 (['status', '-x'], '', 'status=<-x>\n', '', 0),
                 (['status', ''], '', 'status=<>\n', '', 0),
                 (['plan', '-eprod', 'x'], '', 'plan=prod\nname=<x>\n', '', 0),
                 (['plan', '--', '-x'], '', 'plan=dev\nname=<-x>\n', '', 0),
                 (['plan', ''], '', 'plan=dev\nname=<>\n', '', 0),
                 ([], '', '', 'invalid arguments\n', 2),
                 (['unknown'], '', '', 'invalid arguments\n', 2),
                 (['status'], '', '', 'invalid arguments\n', 2),
                 (['status', 'a', 'b'], '', '', 'invalid arguments\n', 2),
                 (['plan'], '', '', 'invalid arguments\n', 2),
                 (['plan', '-e'], '', '', 'invalid arguments\n', 2),
                 (['plan', '-estage', 'x'], '', '', 'invalid arguments\n', 2),
                 (['plan', 'x', '-eprod'], '', '', 'invalid arguments\n', 2),
                 (['-h'], '', '', 'invalid arguments\n', 2)],
 'required.sh': [(['-o', 'report notes.txt', 'a b', ''],
                  '',
                  'destination=report notes.txt\nitem=<a b>\nitem=<>\n',
                  '',
                  0),
                 (['-oout', '--', '-x'],
                  '',
                  'destination=out\nitem=<-x>\n',
                  '',
                  0),
                 (['-o', '--', 'x'], '', 'destination=--\nitem=<x>\n', '', 0),
                 ([], '', '', 'invalid arguments\n', 2),
                 (['x'], '', '', 'invalid arguments\n', 2),
                 (['-o'], '', '', 'invalid arguments\n', 2),
                 (['-o', ''], '', '', 'invalid arguments\n', 2),
                 (['-oout'], '', '', 'invalid arguments\n', 2),
                 (['-o', 'a', '-o', 'a', 'x'],
                  '',
                  '',
                  'invalid arguments\n',
                  2),
                 (['-x', 'x'], '', '', 'invalid arguments\n', 2)]}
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


def run(command, input_text="", cwd="/opt/cli-practice"):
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
