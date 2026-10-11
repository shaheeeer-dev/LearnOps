#!/usr/bin/env bash
set -euo pipefail
exec python3 - <<'PYVALIDATOR'
CHALLENGE = True
TASKS = ['Create executable manifest.sh that accepts no arguments, reads stdin records into an indexed '
 'array preserving blank and unterminated records, prints the count, and prints zero-based '
 'index=<value> records',
 'Create executable counts.sh that counts service names supplied as arguments with associative '
 'storage and prints name=count in first-seen order; names must start with a lowercase ASCII '
 'letter followed only by lowercase letters, digits, underscores, or hyphens; reject any invalid '
 'value with stderr invalid name and exit 2 without partial stdout',
 'Create executable tags.sh that accepts any arguments, lowercases each and replaces every literal '
 'space with an underscore, retains values starting with prod_ followed by at least one character, '
 'and prints the retained count then values in input order, preserving duplicates']
CASES = {'manifest.sh': [([], '', '0\n', '', 0),
                 ([], '\n', '1\n0=<>\n', '', 0),
                 ([], 'one\n', '1\n0=<one>\n', '', 0),
                 ([], 'one\n\nlast', '3\n0=<one>\n1=<>\n2=<last>\n', '', 0),
                 ([], '  padded  \npath\\here\n', '2\n0=<  padded  >\n1=<path\\here>\n', '', 0),
                 ([], '*.log\n50% $HOME\n', '2\n0=<*.log>\n1=<50% $HOME>\n', '', 0),
                 ([], '\n\n', '2\n0=<>\n1=<>\n', '', 0),
                 ([], 'fragment', '1\n0=<fragment>\n', '', 0),
                 (['extra'], '', '', 'invalid arguments\n', 2)],
 'counts.sh': [([], '', '', '', 0),
               (['web'], '', 'web=1\n', '', 0),
               (['web', 'worker', 'web', 'cache', 'worker'],
                '',
                'web=2\nworker=2\ncache=1\n',
                '',
                0),
               (['z', 'a', 'z', 'm', 'a'], '', 'z=2\na=2\nm=1\n', '', 0),
               (['api_2', 'api-2', 'api_2'], '', 'api_2=2\napi-2=1\n', '', 0),
               (['x', 'x', 'x', 'x', 'x', 'x', 'x', 'x', 'x', 'x', 'x', 'x'], '', 'x=12\n', '', 0),
               (['web', 'worker', '', 'web'], '', '', 'invalid name\n', 2),
               (['web', 'worker', 'Web', 'web'], '', '', 'invalid name\n', 2),
               (['web', 'worker', '1app', 'web'], '', '', 'invalid name\n', 2),
               (['web', 'worker', 'two words', 'web'], '', '', 'invalid name\n', 2),
               (['web', 'worker', '*', 'web'], '', '', 'invalid name\n', 2),
               (['web', 'worker', '$(id)', 'web'], '', '', 'invalid name\n', 2),
               (['web', 'worker', 'a.b', 'web'], '', '', 'invalid name\n', 2),
               (['web', 'worker', 'a/b', 'web'], '', '', 'invalid name\n', 2),
               (['web', 'worker', ']', 'web'], '', '', 'invalid name\n', 2)],
 'tags.sh': [([], '', '0\n', '', 0),
             ([''], '', '0\n', '', 0),
             (['PROD Web', 'dev_api', 'prod_', 'prod_api', 'PROD Web'],
              '',
              '3\nprod_web\nprod_api\nprod_web\n',
              '',
              0),
             ([' prod api', 'PROD  Worker', 'PROD_*', 'prod_50%', 'prod_\t'],
              '',
              '4\nprod__worker\nprod_*\nprod_50%\nprod_\t\n',
              '',
              0),
             (['PROD_', 'production_api', 'PROD-API', 'prod_x'], '', '1\nprod_x\n', '', 0),
             (['prod_'], '', '0\n', '', 0)]}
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


def run(command, input_text="", cwd="/opt/string-practice"):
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
