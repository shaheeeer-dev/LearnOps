#!/usr/bin/env bash
set -euo pipefail
exec python3 - <<'PYVALIDATOR'
CHALLENGE = False
TASKS = ['Create executable text.sh that accepts one ASCII argument and prints its length, first three '
 'characters, lowercase form, uppercase form, and original with every literal space replaced by an '
 'underscore',
 'Create executable parts.sh that accepts one argument and prints text after the first slash, '
 'after the last slash, before the last dot, and before the first dot; absent separators leave the '
 'corresponding value unchanged',
 'Create executable list.sh that stores all arguments in an indexed array, appends complete, '
 'prints the element count, and prints zero-based index=<value> records',
 'Create executable lookup.sh using an associative map frontend=8080, worker=9090, cache=6379, and '
 'admin with an empty value; print the value for its one key or stderr unknown key with exit 1 for '
 'an unknown or empty key',
 'Create executable match.sh that takes a basic shell pattern followed by any number of candidates '
 'and prints matching candidates unchanged in input order; require at least the pattern argument',
 'Create executable release.sh that parses one full NAME-vMAJOR.MINOR.PATCH string and prints the '
 'four captured fields on separate lines; invalid releases print invalid release on stderr and '
 'exit 1']
CASES = {'text.sh': [([''], '', '0\n\n\n\n\n', '', 0),
             (['a'], '', '1\na\na\nA\na\n', '', 0),
             (['Ab'], '', '2\nAb\nab\nAB\nAb\n', '', 0),
             (['AbCd'], '', '4\nAbC\nabcd\nABCD\nAbCd\n', '', 0),
             (['Nightly  Job'], '', '12\nNig\nnightly  job\nNIGHTLY  JOB\nNightly__Job\n', '', 0),
             (['  A B  '], '', '7\n  A\n  a b  \n  A B  \n__A_B__\n', '', 0),
             (['*.log'], '', '5\n*.l\n*.log\n*.LOG\n*.log\n', '', 0),
             (['50% $HOME'], '', '9\n50%\n50% $home\n50% $HOME\n50%_$HOME\n', '', 0),
             (['a\\b'], '', '3\na\\b\na\\b\nA\\B\na\\b\n', '', 0),
             (['a\tb'], '', '3\na\tb\na\tb\nA\tB\na\tb\n', '', 0),
             ([], '', '', 'invalid arguments\n', 2),
             (['a', 'b'], '', '', 'invalid arguments\n', 2)],
 'parts.sh': [(['build/output/app.tar.gz'],
               '',
               'output/app.tar.gz\napp.tar.gz\nbuild/output/app.tar\nbuild/output/app\n',
               '',
               0),
              (['plain'], '', 'plain\nplain\nplain\nplain\n', '', 0),
              (['.env'], '', '.env\n.env\n\n\n', '', 0),
              (['dir/'], '', '\n\ndir/\ndir/\n', '', 0),
              (['a.b/c.d'], '', 'c.d\nc.d\na.b/c\na\n', '', 0),
              (['a/b/c'], '', 'b/c\nc\na/b/c\na/b/c\n', '', 0),
              (['a..b'], '', 'a..b\na..b\na.\na\n', '', 0),
              ([''], '', '\n\n\n\n', '', 0),
              (['/'], '', '\n\n/\n/\n', '', 0),
              (['a b/*.log'], '', '*.log\n*.log\na b/*\na b/*\n', '', 0),
              ([], '', '', 'invalid arguments\n', 2),
              (['a', 'b'], '', '', 'invalid arguments\n', 2)],
 'list.sh': [([], '', '1\n0=<complete>\n', '', 0),
             ([''], '', '2\n0=<>\n1=<complete>\n', '', 0),
             (['a b', '', '*.log', '50%', 'a\\b'],
              '',
              '6\n0=<a b>\n1=<>\n2=<*.log>\n3=<50%>\n4=<a\\b>\n5=<complete>\n',
              '',
              0),
             (['complete', 'complete'], '', '3\n0=<complete>\n1=<complete>\n2=<complete>\n', '', 0),
             (['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'],
              '',
              '13\n'
              '0=<0>\n'
              '1=<1>\n'
              '2=<2>\n'
              '3=<3>\n'
              '4=<4>\n'
              '5=<5>\n'
              '6=<6>\n'
              '7=<7>\n'
              '8=<8>\n'
              '9=<9>\n'
              '10=<10>\n'
              '11=<11>\n'
              '12=<complete>\n',
              '',
              0)],
 'lookup.sh': [(['frontend'], '', '8080\n', '', 0),
               (['worker'], '', '9090\n', '', 0),
               (['cache'], '', '6379\n', '', 0),
               (['admin'], '', '\n', '', 0),
               ([''], '', '', 'unknown key\n', 1),
               (['unknown'], '', '', 'unknown key\n', 1),
               (['FRONTEND'], '', '', 'unknown key\n', 1),
               (['frontend extra'], '', '', 'unknown key\n', 1),
               (['*'], '', '', 'unknown key\n', 1),
               (['$(id)'], '', '', 'unknown key\n', 1),
               ([']'], '', '', 'unknown key\n', 1),
               ([], '', '', 'invalid arguments\n', 2),
               (['frontend', 'worker'], '', '', 'invalid arguments\n', 2)],
 'match.sh': [(['*.log', 'alpha.log', 'job notes.log', 'x.LOG', '*.log', 'x.txt'],
               '',
               'alpha.log\njob notes.log\n*.log\n',
               '',
               0),
              (['a?', 'a', 'ab', 'a1', 'abc'], '', 'ab\na1\n', '', 0),
              (['[a-c]*', 'alpha', 'beta', 'cat', 'dog'], '', 'alpha\nbeta\ncat\n', '', 0),
              (['[!a]*', 'alpha', 'beta', ''], '', 'beta\n', '', 0),
              (['*', '', 'a b', 'x/y', '.hidden'], '', '\na b\nx/y\n.hidden\n', '', 0),
              (['literal', 'literal', 'literalx'], '', 'literal\n', '', 0),
              (['*.log'], '', '', '', 0),
              (['', '', 'one'], '', '\n', '', 0),
              ([], '', '', 'invalid arguments\n', 2)],
 'release.sh': [(['api-v1.2.3'], '', 'api\n1\n2\n3\n', '', 0),
                (['worker2-v01.002.0003'], '', 'worker2\n01\n002\n0003\n', '', 0),
                (['a-v0.0.0'], '', 'a\n0\n0\n0\n', '', 0),
                (['a1-v99999.1.2'], '', 'a1\n99999\n1\n2\n', '', 0),
                ([''], '', '', 'invalid release\n', 1),
                (['API-v1.2.3'], '', '', 'invalid release\n', 1),
                (['1app-v1.2.3'], '', '', 'invalid release\n', 1),
                (['app-name-v1.2.3'], '', '', 'invalid release\n', 1),
                (['api-v1x2x3'], '', '', 'invalid release\n', 1),
                (['prefix api-v1.2.3'], '', '', 'invalid release\n', 1),
                (['api-v1.2.3-extra'], '', '', 'invalid release\n', 1),
                (['api-v1.2'], '', '', 'invalid release\n', 1),
                (['api-v1.2.3\n'], '', '', 'invalid release\n', 1),
                (['api-v1..3'], '', '', 'invalid release\n', 1),
                (['api-v-1.2.3'], '', '', 'invalid release\n', 1),
                (['api-v1.2.3.4'], '', '', 'invalid release\n', 1),
                ([], '', '', 'invalid arguments\n', 2),
                (['a', 'b'], '', '', 'invalid arguments\n', 2)]}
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
