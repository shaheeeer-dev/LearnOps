#!/usr/bin/env bash
set -euo pipefail
exec python3 - <<'PYVALIDATOR'
CHALLENGE = True
TASKS = ['Create executable dispatch.sh that writes its first argument to stderr and forwards the '
 'remaining arguments unchanged to /opt/io-practice/show-args.sh on stdout; at least one argument '
 'is supplied',
 'Create executable record.sh that reads two complete lines preserving whitespace and backslashes '
 'and prints them only after both reads succeed; incomplete input must produce no output and exit '
 '1',
 'Create executable report.sh that copies the readable file given as its first argument exactly to '
 'stdout and writes report complete with a newline to stderr']
CASES = {'dispatch.sh': [(['channel'], '', 'argc=0\n', 'channel\n', 0),
                 (['channel', ''], '', 'argc=1\n<>\n', 'channel\n', 0),
                 (['channel', 'worker'], '', 'argc=1\n<worker>\n', 'channel\n', 0),
                 (['channel', 'nightly  job', ''],
                  '',
                  'argc=2\n<nightly  job>\n<>\n',
                  'channel\n',
                  0),
                 (['channel', '*.log', 'a\\b', 'cost 50%'],
                  '',
                  'argc=3\n<*.log>\n<a\\b>\n<cost 50%>\n',
                  'channel\n',
                  0),
                 (['channel', '$(whoami); echo data', 'second', 'third'],
                  '',
                  'argc=3\n<$(whoami); echo data>\n<second>\n<third>\n',
                  'channel\n',
                  0),
                 (['', 'a b', ''], '', 'argc=2\n<a b>\n<>\n', '\n', 0)],
 'record.sh': [([], 'name\nvalue\nignored\n', 'name\nvalue\n', '', 0),
               ([], '\n\nignored\n', '\n\n', '', 0),
               ([], '  name  \npath\\here\nignored\n', '  name  \npath\\here\n', '', 0),
               ([], '*.log\n50% $HOME\nignored\n', '*.log\n50% $HOME\n', '', 0),
               ([], '', '', '', 1),
               ([], 'one\n', '', '', 1),
               ([], 'one\ntwo', '', '', 1),
               ([], 'fragment', '', '', 1)],
 'report.sh': [(['/opt/io-practice/message.txt'],
                '',
                'first line\nsecond line\n',
                'report complete\n',
                0),
               (['/opt/io-practice/file with spaces.txt'],
                '',
                '  edge spaces  \npath\\to\\file\n',
                'report complete\n',
                0),
               (['/opt/io-practice/no-newline.txt'], '', 'last fragment', 'report complete\n', 0),
               (['/opt/io-practice/empty.txt'], '', '', 'report complete\n', 0),
               (['/opt/io-practice/-draft.txt'], '', 'draft\n', 'report complete\n', 0),
               (['/opt/io-practice/alpha.log'], '', 'alpha\n', 'report complete\n', 0),
               (['/opt/io-practice/beta.log'], '', 'beta\n', 'report complete\n', 0)]}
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


def run(command, input_text="", cwd="/opt/io-practice"):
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
