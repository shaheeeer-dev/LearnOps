#!/usr/bin/env bash
set -euo pipefail
exec python3 - <<'PYVALIDATOR'
CHALLENGE = True
TASKS = ['Create executable normalize.sh that accepts no arguments and normalizes '
 'valid uppercase-key assignments into KEY=value while discarding all invalid '
 'records, comments, and blanks',
 'Create executable setdest.sh that accepts one literal value and replaces '
 'every whole record beginning with DEST= by DEST= followed by that value, '
 'preserving all other records and treating replacement metacharacters '
 'literally',
 'Create executable adjacent.sh that accepts no arguments and collapses each '
 'consecutive run of identical records into one record without sorting or '
 'removing nonadjacent duplicates']
CASES = {'normalize.sh': [([],
                   ' A = one/two \n'
                   'B=\n'
                   '_C2 = x-y.z_3\n'
                   '#comment\n'
                   'invalid = no\n'
                   'A=has space\n'
                   'A=ok # inline\n',
                   'A=one/two\nB=\n_C2=x-y.z_3\n',
                   '',
                   0),
                  ([], '\tPORT\t=\t080\t\nA==x\n1BAD=x\n', 'PORT=080\n', '', 0),
                  ([], '', '', '', 0),
                  (['x'], 'do not print\n', '', 'invalid arguments\n', 2)],
 'setdest.sh': [([''],
                 'DEST=old\nOTHER=yes\nDEST=again\n',
                 'DEST=\nOTHER=yes\nDEST=\n',
                 '',
                 0),
                (['new/path'],
                 'DEST=old\nOTHER=yes\nDEST=again\n',
                 'DEST=new/path\nOTHER=yes\nDEST=new/path\n',
                 '',
                 0),
                (['a&b'],
                 'DEST=old\nOTHER=yes\nDEST=again\n',
                 'DEST=a&b\nOTHER=yes\nDEST=a&b\n',
                 '',
                 0),
                (['a|b'],
                 'DEST=old\nOTHER=yes\nDEST=again\n',
                 'DEST=a|b\nOTHER=yes\nDEST=a|b\n',
                 '',
                 0),
                (['path\\here'],
                 'DEST=old\nOTHER=yes\nDEST=again\n',
                 'DEST=path\\here\nOTHER=yes\nDEST=path\\here\n',
                 '',
                 0),
                (['\\1 & $HOME $(id)'],
                 'DEST=old\nOTHER=yes\nDEST=again\n',
                 'DEST=\\1 & $HOME $(id)\nOTHER=yes\nDEST=\\1 & $HOME $(id)\n',
                 '',
                 0),
                (['  spaces  '],
                 'DEST=old\nOTHER=yes\nDEST=again\n',
                 'DEST=  spaces  \nOTHER=yes\nDEST=  spaces  \n',
                 '',
                 0),
                (['-n'],
                 'DEST=old\nOTHER=yes\nDEST=again\n',
                 'DEST=-n\nOTHER=yes\nDEST=-n\n',
                 '',
                 0),
                (['new'],
                 'xDEST=keep\n DEST=keep\n',
                 'xDEST=keep\n DEST=keep\n',
                 '',
                 0),
                (['x'], '', '', '', 0),
                ([], 'do not print\n', '', 'invalid arguments\n', 2),
                (['x', 'y'], 'do not print\n', '', 'invalid arguments\n', 2)],
 'adjacent.sh': [([], 'a\na\na\nb\na\na\n', 'a\nb\na\n', '', 0),
                 ([], '\n\n x \n x \nx\n\n\n', '\n x \nx\n\n', '', 0),
                 ([], 'only\n', 'only\n', '', 0),
                 ([], '*.log\n*.log\na\\b\na\\b\n', '*.log\na\\b\n', '', 0),
                 ([], '', '', '', 0),
                 (['x'], 'do not print\n', '', 'invalid arguments\n', 2)]}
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


def run(command, input_text="", cwd="/opt/sed-practice"):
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
