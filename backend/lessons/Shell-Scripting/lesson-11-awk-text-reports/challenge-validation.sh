#!/usr/bin/env bash
set -euo pipefail
exec python3 - <<'PYVALIDATOR'
CHALLENGE = True
TASKS = ['Create executable checked.sh that accepts no arguments, validates every '
 'tab-separated service amount, and prints total=N only when the entire input '
 'is valid; an invalid record prints invalid record on stderr and exits 2 with '
 'no stdout',
 'Create executable lookup.sh that accepts a mapping filename and a requests '
 'filename and prints key=value for each request, using UNKNOWN only for '
 'absent keys and supporting an empty mapping file',
 'Create executable report.sh that accepts no arguments and prints per-service '
 'request count, failed count, and average duration in first-seen service '
 'order with tab-separated fields']
CASES = {'checked.sh': [([], 'api\t008\nworker\t2\n', 'total=10\n', '', 0),
                ([], '', 'total=0\n', '', 0),
                ([], 'api\t100000', 'total=100000\n', '', 0),
                ([], '\n', '', 'invalid record\n', 2),
                ([], 'api\t1\nbad row\n', '', 'invalid record\n', 2),
                ([], 'api\t1x\n', '', 'invalid record\n', 2),
                ([], 'api\t-1\n', '', 'invalid record\n', 2),
                ([], 'api\t1.5\n', '', 'invalid record\n', 2),
                ([], 'API\t1\n', '', 'invalid record\n', 2),
                ([], 'api\t100001\n', '', 'invalid record\n', 2),
                ([], 'api\t1\textra\n', '', 'invalid record\n', 2),
                ([], 'api\t\n', '', 'invalid record\n', 2),
                ([], 'api\t 2\n', '', 'invalid record\n', 2),
                (['x'], 'must not print\n', '', 'invalid arguments\n', 2)],
 'lookup.sh': [(['/opt/awk-practice/mapping.tsv',
                 '/opt/awk-practice/requests.txt'],
                '',
                'worker=0\nadmin=\nmissing=UNKNOWN\napi=8080\napi=8080\n',
                '',
                0),
               (['/opt/awk-practice/empty.tsv',
                 '/opt/awk-practice/requests.txt'],
                '',
                'worker=UNKNOWN\n'
                'admin=UNKNOWN\n'
                'missing=UNKNOWN\n'
                'api=UNKNOWN\n'
                'api=UNKNOWN\n',
                '',
                0),
               (['/opt/awk-practice/mapping copy.tsv',
                 '/opt/awk-practice/requests.txt'],
                '',
                'worker=0\nadmin=\nmissing=UNKNOWN\napi=8080\napi=8080\n',
                '',
                0),
               (['/opt/awk-practice/mapping.tsv',
                 '/opt/awk-practice/empty.tsv'],
                '',
                '',
                '',
                0),
               ([], 'must not print\n', '', 'invalid arguments\n', 2),
               (['one'], 'must not print\n', '', 'invalid arguments\n', 2),
               (['one', 'two', 'three'],
                'must not print\n',
                '',
                'invalid arguments\n',
                2)],
 'report.sh': [([],
                'worker\tok\t10\n'
                'api\tfail\t100\n'
                'worker\tfail\t20\n'
                'api\tok\t1\n',
                'worker\t2\t1\t15.00\napi\t2\t1\t50.50\n',
                '',
                0),
               ([], 'a\tok\t0\na\tok\t1\na\tok\t1', 'a\t3\t0\t0.67\n', '', 0),
               ([], 'z\tfail\t0\n', 'z\t1\t1\t0.00\n', '', 0),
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
