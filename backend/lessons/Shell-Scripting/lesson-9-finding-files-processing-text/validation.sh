#!/usr/bin/env bash
set -euo pipefail
exec python3 - <<'PYVALIDATOR'
CHALLENGE = False
TASKS = ['Create executable findlogs.sh that accepts one absolute directory and prints '
 'all regular files whose basename ends in .log as sorted NUL-terminated full '
 'paths without following symlinks',
 'Create executable literal.sh that accepts one literal pattern and prints '
 'matching stdin lines unchanged using fixed-string matching, returning 0 for '
 'matches and 1 for no matches',
 'Create executable fields.sh that accepts no arguments and selects '
 'tab-separated fields one and three from each stdin record, preserving empty '
 'fields and passing delimiter-free records through',
 'Create executable unique.sh that accepts no arguments and prints distinct '
 'stdin lines in C-locale lexical order, retaining one blank line when present',
 'Create executable frequency.sh that accepts no arguments and prints count '
 'and name separated by one tab for each distinct service name, sorted by name '
 'in C-locale order',
 'Create executable window.sh that accepts no arguments and copies the first '
 'three stdin lines, preserving an unterminated final line']
CASES = {'findlogs.sh': [(['/opt/text-practice/tree'],
                  '',
                  '/opt/text-practice/tree/.hidden.log\x00/opt/text-practice/tree/app.log\x00/opt/text-practice/tree/job '
                  'notes.log\x00/opt/text-practice/tree/line\n'
                  'break.log\x00/opt/text-practice/tree/sub/worker.log\x00',
                  '',
                  0),
                 (['/opt/text-practice/empty'], '', '', '', 0),
                 (['/opt/text-practice/other'],
                  '',
                  '/opt/text-practice/other/external.log\x00',
                  '',
                  0),
                 ([], '', '', 'invalid arguments\n', 2),
                 (['/opt/text-practice/tree', 'extra'],
                  '',
                  '',
                  'invalid arguments\n',
                  2)],
 'literal.sh': [(['api.v1'],
                 'api.v1 ready\napixv1 failed\n',
                 'api.v1 ready\n',
                 '',
                 0),
                (['[x]'], '[x]\nx\n', '[x]\n', '', 0),
                (['-n'], '-n flag\nother\n', '-n flag\n', '', 0),
                ([''], 'a\n\nlast', 'a\n\nlast\n', '', 0),
                (['missing'], 'present\n', '', '', 1),
                (['x'], '', '', '', 1),
                ([], '', '', 'invalid arguments\n', 2),
                (['a', 'b'], '', '', 'invalid arguments\n', 2)],
 'fields.sh': [([],
                'api\t8080\tready\nworker\t9090\tbusy\n',
                'api\tready\nworker\tbusy\n',
                '',
                0),
               ([],
                '\tsecond\t\nplain\n\nfirst\tsecond\n',
                '\t\nplain\n\nfirst\n',
                '',
                0),
               ([], 'one\ttwo\tthree\tfour', 'one\tthree\n', '', 0),
               ([], '', '', '', 0),
               (['extra'], '', '', 'invalid arguments\n', 2)],
 'unique.sh': [([], 'b\na\nb\n\nA\na\n', '\nA\na\nb\n', '', 0),
               ([], 'web api\nweb api\n*.log', '*.log\nweb api\n', '', 0),
               ([], '', '', '', 0),
               (['extra'], '', '', 'invalid arguments\n', 2)],
 'frequency.sh': [([],
                   'worker\napi\nworker\napi\napi\nzeta',
                   '3\tapi\n2\tworker\n1\tzeta\n',
                   '',
                   0),
                  ([], 'b\na\nb\n', '1\ta\n2\tb\n', '', 0),
                  ([], '', '', '', 0),
                  (['extra'], '', '', 'invalid arguments\n', 2)],
 'window.sh': [([], 'a\nb\nc\nd\n', 'a\nb\nc\n', '', 0),
               ([], 'a\n\nlast', 'a\n\nlast', '', 0),
               ([], 'x', 'x', '', 0),
               ([], '', '', '', 0),
               (['extra'], '', '', 'invalid arguments\n', 2)]}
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


def run(command, input_text="", cwd="/opt/text-practice"):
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
