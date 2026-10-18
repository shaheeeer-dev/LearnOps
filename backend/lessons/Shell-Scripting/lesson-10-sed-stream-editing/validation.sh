#!/usr/bin/env bash
set -euo pipefail
exec python3 - <<'PYVALIDATOR'
CHALLENGE = False
TASKS = ['Create executable upgrade.sh that accepts no arguments and replaces every '
 'literal HTTP scheme occurrence with the HTTPS scheme in stdin without changing other '
 'text',
 'Create executable errors.sh that accepts no arguments and prints only stdin '
 'records beginning with ERROR followed by a literal space, exactly once each',
 'Create executable clean.sh that accepts no arguments and removes blank or '
 'space-and-tab-only records and records whose first nonblank character is # '
 'while preserving every other record unchanged',
 'Create executable ports.sh that accepts no arguments and converts valid '
 'whole service-and-port records separated by a colon into service=digits while discarding all other '
 'records and preserving leading zeros',
 'Create executable section.sh that accepts no arguments and prints the '
 'contents of each exact BEGIN-to-END range, excluding exact marker records '
 'and ignoring records outside the ranges',
 'Create executable redact.sh that accepts no arguments and replaces every '
 'token= followed by one or more non-whitespace characters with '
 'token=[REDACTED], leaving empty token= values unchanged']
CASES = {'upgrade.sh': [([],
                 'http://a http://b\nhttps://c\n',
                 'https://a https://b\nhttps://c\n',
                 '',
                 0),
                ([], 'httpX//a\nHTTP://a\n\n', 'httpX//a\nHTTP://a\n\n', '', 0),
                ([], '', '', '', 0),
                (['x'], 'do not print\n', '', 'invalid arguments\n', 2)],
 'errors.sh': [([],
                'ERROR down\nINFO ok\nERROR \nERROR\n ERROR no\nERROR\tno\n',
                'ERROR down\nERROR \n',
                '',
                0),
               ([], 'ERROR a\nERROR b\n', 'ERROR a\nERROR b\n', '', 0),
               ([], 'INFO only\n', '', '', 0),
               ([], '', '', '', 0),
               (['x'], 'do not print\n', '', 'invalid arguments\n', 2)],
 'clean.sh': [([],
               '  # comment\n\t# tab\n\n \t \n keep \nvalue#tag\n',
               ' keep \nvalue#tag\n',
               '',
               0),
              ([], '#all\n\n', '', '', 0),
              ([], 'a\n\tb\n', 'a\n\tb\n', '', 0),
              ([], '', '', '', 0),
              (['x'], 'do not print\n', '', 'invalid arguments\n', 2)],
 'ports.sh': [([],
               'api:080\n'
               'worker-2:9090\n'
               '_bad:1\n'
               'API:2\n'
               'api:x\n'
               'api:12x\n'
               ' api:3\n'
               'api:3 \n',
               'api=080\nworker-2=9090\n',
               '',
               0),
              ([], 'a:0\na_b:001\n', 'a=0\na_b=001\n', '', 0),
              ([], '', '', '', 0),
              (['x'], 'do not print\n', '', 'invalid arguments\n', 2)],
 'section.sh': [([],
                 'outside\nBEGIN\none\n\nEND\nignored\nBEGIN\ntwo\nEND\n',
                 'one\n\ntwo\n',
                 '',
                 0),
                ([], 'BEGIN\nEND\n', '', '', 0),
                ([], 'BEGIN\na\nBEGIN\nb\n', 'a\nb\n', '', 0),
                ([], ' BEGIN\nx\nEND\n', '', '', 0),
                ([], '', '', '', 0),
                (['x'], 'do not print\n', '', 'invalid arguments\n', 2)],
 'redact.sh': [([],
                'token=abc token=def\nplain\n',
                'token=[REDACTED] token=[REDACTED]\nplain\n',
                '',
                0),
               ([],
                'token=\ntoken=abc&def/path\tTOKEN=no\n',
                'token=\ntoken=[REDACTED]\tTOKEN=no\n',
                '',
                0),
               ([], 'xtoken=a\n', 'xtoken=[REDACTED]\n', '', 0),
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
