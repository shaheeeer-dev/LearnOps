#!/usr/bin/env bash
set -euo pipefail
exec python3 - <<'PYVALIDATOR'
CHALLENGE = False
TASKS = ['Create executable flags.sh that parses -v and -n with getopts, rejects '
 'operands, and prints verbose=N then dry_run=N with zero defaults',
 'Create executable options.sh that parses -e environment and -r replicas with '
 'getopts, validates every supplied value, rejects operands, and prints '
 'environment=VALUE then replicas=N',
 'Create executable operands.sh that parses -p prefix with getopts and prints '
 'prefix=<operand> for each required operand while preserving argument '
 'boundaries',
 'Create executable help.sh that accepts exactly one of -h, --help, or '
 '--version and prints the exact informational output specified in the lesson',
 'Create executable repeat.sh that parses -n count with getopts and prints its '
 'exactly one text operand count times, validating the count from 1 through 3',
 'Create executable input.sh that parses -f source with getopts and no '
 'operands, copying stdin for - or a readable regular file otherwise without '
 'changing bytes']
CASES = {'flags.sh': [([], '', 'verbose=0\ndry_run=0\n', '', 0),
              (['-vn'], '', 'verbose=1\ndry_run=1\n', '', 0),
              (['-v', '-v', '--'], '', 'verbose=1\ndry_run=0\n', '', 0),
              (['-x'], '', '', 'invalid arguments\n', 2),
              (['name'], '', '', 'invalid arguments\n', 2),
              (['--', '-v'], '', '', 'invalid arguments\n', 2)],
 'options.sh': [([], '', 'environment=dev\nreplicas=1\n', '', 0),
                (['-eprod', '-r5'],
                 '',
                 'environment=prod\nreplicas=5\n',
                 '',
                 0),
                (['-r', '2', '-estage', '-e', 'dev'],
                 '',
                 'environment=dev\nreplicas=2\n',
                 '',
                 0),
                (['-e'], '', '', 'invalid arguments\n', 2),
                (['-r'], '', '', 'invalid arguments\n', 2),
                (['-e', 'bad'], '', '', 'invalid arguments\n', 2),
                (['-r', '0'], '', '', 'invalid arguments\n', 2),
                (['-r', '01'], '', '', 'invalid arguments\n', 2),
                (['-r', '6'], '', '', 'invalid arguments\n', 2),
                (['-r', '2x'], '', '', 'invalid arguments\n', 2),
                (['-r', '9', '-r', '2'], '', '', 'invalid arguments\n', 2),
                (['extra'], '', '', 'invalid arguments\n', 2),
                (['-x'], '', '', 'invalid arguments\n', 2),
                (['-e', ''], '', '', 'invalid arguments\n', 2)],
 'operands.sh': [(['a b', '', '*.log'],
                  '',
                  'item=<a b>\nitem=<>\nitem=<*.log>\n',
                  '',
                  0),
                 (['-p', 'tag', '--', '-x'], '', 'tag=<-x>\n', '', 0),
                 (['-pX', 'one', '-p', 'Y'],
                  '',
                  'X=<one>\nX=<-p>\nX=<Y>\n',
                  '',
                  0),
                 (['-p', '', 'x'], '', '=<x>\n', '', 0),
                 (['-p', '--', 'x'], '', '--=<x>\n', '', 0),
                 ([], '', '', 'invalid arguments\n', 2),
                 (['-p'], '', '', 'invalid arguments\n', 2),
                 (['-x', 'a'], '', '', 'invalid arguments\n', 2),
                 (['--'], '', '', 'invalid arguments\n', 2)],
 'help.sh': [(['-h'], '', 'Usage: tool [OPTIONS] ITEM\n', '', 0),
             (['--help'], '', 'Usage: tool [OPTIONS] ITEM\n', '', 0),
             (['--version'], '', 'tool 1.0\n', '', 0),
             ([], '', '', 'invalid arguments\n', 2),
             (['--help', 'x'], '', '', 'invalid arguments\n', 2),
             (['-x'], '', '', 'invalid arguments\n', 2)],
 'repeat.sh': [(['hello'], '', 'hello\n', '', 0),
               (['-n3', 'a b'], '', 'a b\na b\na b\n', '', 0),
               (['-n', '2', '--', '-x'], '', '-x\n-x\n', '', 0),
               ([''], '', '\n', '', 0),
               (['-n2', '-n1', 'x'], '', 'x\n', '', 0),
               ([], '', '', 'invalid arguments\n', 2),
               (['-n'], '', '', 'invalid arguments\n', 2),
               (['-n0', 'x'], '', '', 'invalid arguments\n', 2),
               (['-n04', 'x'], '', '', 'invalid arguments\n', 2),
               (['-n4', '-n2', 'x'], '', '', 'invalid arguments\n', 2),
               (['a', 'b'], '', '', 'invalid arguments\n', 2),
               (['x', '-n2'], '', '', 'invalid arguments\n', 2),
               (['-x'], '', '', 'invalid arguments\n', 2)],
 'input.sh': [([], 'a\n\nlast', 'a\n\nlast', '', 0),
              (['-f', '-'], 'end\n\n', 'end\n\n', '', 0),
              (['-f', '/opt/cli-practice/input notes.txt'],
               '',
               'alpha\n\nlast',
               '',
               0),
              (['-f/opt/cli-practice/empty.txt'], '', '', '', 0),
              (['-f', '/opt/cli-practice/missing'],
               '',
               '',
               'cannot read input\n',
               1),
              (['-f', '/opt/cli-practice'], '', '', 'cannot read input\n', 1),
              (['-f'], '', '', 'invalid arguments\n', 2),
              (['-f', ''], '', '', 'invalid arguments\n', 2),
              (['extra'], '', '', 'invalid arguments\n', 2),
              (['-x'], '', '', 'invalid arguments\n', 2)]}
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
