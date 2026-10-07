#!/usr/bin/env bash
set -euo pipefail
exec python3 - <<'PYVALIDATOR'
CHALLENGE = False
TASKS = ['Create ~/workspace/hello.sh with #!/bin/bash as its first line and a separate comment; bash hello.sh must print only Hello LearnOps! followed by a newline and exit 0', 'Make hello.sh executable by learner so ./hello.sh prints the same greeting and exits 0', 'Repair ~/workspace/report.sh so bash -n succeeds and bash report.sh prints Shell scripting and Practice complete on separate lines with a final newline and exits 0', 'Fix only the first line of ~/workspace/interpreter.sh to #!/bin/bash, preserve the supplied body, and make it executable so ./interpreter.sh prints Bash selected followed by a newline and exits 0', 'Create an executable ~/workspace/status.sh with #!/bin/bash that prints Check complete followed by a newline and exits 7; save its exit status alone with a newline in ~/workspace/status.txt']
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
EXPECTED_BODY = b"# Keep this body unchanged.\nprintf '%s\\n' 'Bash selected'\n"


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


names = ['ready.sh', 'audit.sh', 'review.sh', 'review-status.txt'] if CHALLENGE else ['hello.sh', 'report.sh', 'interpreter.sh', 'status.sh', 'status.txt']
# Read all submissions before executing any learner script. Never source them.
files = {name: read_file(name) for name in names}


def limits():
    resource.setrlimit(resource.RLIMIT_CPU, (2, 2))
    resource.setrlimit(resource.RLIMIT_FSIZE, (65536, 65536))
    # Process counts are bounded by Docker PidsLimit (256) per container.
    # RLIMIT_NPROC counts the UID across containers and can reject valid forks
    # when another lab or the CI runner uses the same numeric learner UID.


def run(command):
    # Drop identity before exec; root-owned snapshots cannot be modified by the
    # learner process. File-backed output and limits prevent unbounded capture.
    with tempfile.TemporaryFile() as out, tempfile.TemporaryFile() as err:
        process = subprocess.Popen(
            command, stdin=subprocess.DEVNULL, stdout=out, stderr=err, cwd=WORK,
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


with tempfile.TemporaryDirectory(prefix='learnops-shell-check-') as directory:
    os.chmod(directory, 0o755)
    cache = {}

    def valid_script(name, output, status=0, direct=False, comment=False, keep_body=False):
        record = files.get(name)
        if record is None:
            return False
        data, mode = record
        if not data.startswith(b'#!/bin/bash\n') or b'\r' in data or b'\x00' in data:
            return False
        if comment and not any(line.strip().startswith(b'#') and not line.strip().startswith(b'#!') for line in data.splitlines()[1:]):
            return False
        if keep_body and data.split(b'\n', 1)[1] != EXPECTED_BODY:
            return False
        if direct and not mode & stat.S_IXUSR:
            return False
        snapshot = Path(directory) / name
        if not snapshot.exists():
            snapshot.write_bytes(data)
            snapshot.chmod(0o555)
        if (name, 'syntax') not in cache:
            cache[name, 'syntax'] = run(['/bin/bash', '-n', str(snapshot)])
        if cache[name, 'syntax'] != (0, b'', b''):
            return False
        key = (name, 'direct' if direct else 'bash')
        if key not in cache:
            cache[key] = run([str(snapshot)] if direct else ['/bin/bash', str(snapshot)])
        return cache[key] == (status, output, b'')

    def status_script(name, answer, output, code):
        record = files.get(answer)
        return record is not None and record[0] == f'{code}\n'.encode() and valid_script(name, output, code, direct=True)

    if CHALLENGE:
        checks = [
            lambda: valid_script('ready.sh', b'Maintenance ready\nNo changes made\n', direct=True, comment=True),
            lambda: valid_script('audit.sh', b'Audit complete\n', direct=True),
            lambda: status_script('review.sh', 'review-status.txt', b'Review required\n', 3),
        ]
        hints = ['Use the required first line and a comment, set owner execute permission, and check exact two-line output.', 'Repair both the shebang and quoting, then set owner execute permission and test direct execution.', 'Check real script output and exit 3, then immediately save its status from the terminal.']
    else:
        checks = [
            lambda: valid_script('hello.sh', b'Hello LearnOps!\n', comment=True),
            lambda: valid_script('hello.sh', b'Hello LearnOps!\n', direct=True, comment=True),
            lambda: valid_script('report.sh', b'Shell scripting\nPractice complete\n'),
            lambda: valid_script('interpreter.sh', b'Bash selected\n', direct=True, keep_body=True),
            lambda: status_script('status.sh', 'status.txt', b'Check complete\n', 7),
        ]
        hints = ['Create a normal readable file with the required first line, comment, and exact greeting.', 'Keep the greeting script correct and add owner execute permission with chmod u+x.', 'Fix the quote, check bash -n, and print exactly the two requested lines.', 'Change only the shebang, preserve the body, and add owner execute permission.', 'The executable script must actually exit 7; save $? immediately after running it.']
    passed = 0
    for i, (description, check, hint) in enumerate(zip(TASKS, checks, hints), 1):
        try:
            ok = check()
        except (OSError, ValueError, subprocess.SubprocessError):
            ok = False
        passed += bool(ok)
        print(f'TASK:{"C" if CHALLENGE else "T"}{i}:{description}:{"PASS" if ok else "FAIL"}:{"Correct" if ok else hint}')
    print(f'\nResults: {passed} passed, {len(TASKS) - passed} failed')
    print(('CHALLENGE' if CHALLENGE else 'LAB') + '_STATUS:' + ('COMPLETE' if passed == len(TASKS) else 'INCOMPLETE'))
    raise SystemExit(0 if passed == len(TASKS) else 1)

PYVALIDATOR
