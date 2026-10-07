#!/usr/bin/env bash
set -euo pipefail
exec python3 - <<'PYVALIDATOR'
CHALLENGE = True
TASKS = ['Create executable stage.sh that prints DEPLOY_STAGE or preview only when DEPLOY_STAGE is unset and '
 'preserves an explicitly empty value',
 'Create executable banner.sh that prints literal ${APP_NAME} on the first line and the value of '
 'APP_NAME followed by _release on the second',
 'Create executable handoff.sh that exports RELEASE_LABEL from BUILD_LABEL and runs '
 '/opt/shell-practice/show-release.sh with only the child output']
CASES = {'stage.sh': [({}, '/opt/shell-practice', 'preview\n'),
              ({'DEPLOY_STAGE': 'api'}, '/opt/shell-practice', 'api\n'),
              ({'DEPLOY_STAGE': 'nightly  worker'}, '/opt/shell-practice', 'nightly  worker\n'),
              ({'DEPLOY_STAGE': '*.log'}, '/opt/shell-practice', '*.log\n'),
              ({'DEPLOY_STAGE': ''}, '/opt/shell-practice', '\n'),
              ({'DEPLOY_STAGE': 'cost 50% $HOME; $(whoami)'},
               '/opt/shell-practice',
               'cost 50% $HOME; $(whoami)\n')],
 'banner.sh': [({'APP_NAME': 'api'}, '/opt/shell-practice', '${APP_NAME}\napi_release\n'),
               ({'APP_NAME': 'nightly  worker'},
                '/opt/shell-practice',
                '${APP_NAME}\nnightly  worker_release\n'),
               ({'APP_NAME': '*.log'}, '/opt/shell-practice', '${APP_NAME}\n*.log_release\n'),
               ({'APP_NAME': ''}, '/opt/shell-practice', '${APP_NAME}\n_release\n'),
               ({'APP_NAME': 'cost 50% $HOME; $(whoami)'},
                '/opt/shell-practice',
                '${APP_NAME}\ncost 50% $HOME; $(whoami)_release\n')],
 'handoff.sh': [({'BUILD_LABEL': 'api'}, '/opt/shell-practice', 'release=api\n'),
                ({'BUILD_LABEL': 'nightly  worker'}, '/opt/shell-practice', 'release=nightly  worker\n'),
                ({'BUILD_LABEL': '*.log'}, '/opt/shell-practice', 'release=*.log\n'),
                ({'BUILD_LABEL': ''}, '/opt/shell-practice', 'release=\n'),
                ({'BUILD_LABEL': 'cost 50% $HOME; $(whoami)'},
                 '/opt/shell-practice',
                 'release=cost 50% $HOME; $(whoami)\n')]}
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


def run(command, inputs=None, cwd=WORK):
    # Drop identity before exec; root-owned snapshots cannot be modified by the
    # learner process. File-backed output and limits prevent unbounded capture.
    with tempfile.TemporaryFile() as out, tempfile.TemporaryFile() as err:
        process = subprocess.Popen(
            command, stdin=subprocess.DEVNULL, stdout=out, stderr=err, cwd=cwd,
            user=LEARNER.pw_uid, group=LEARNER.pw_gid, extra_groups=[],
            start_new_session=True, preexec_fn=limits,
            env={'PATH': '/usr/bin:/bin', 'HOME': '/home/learner', 'USER': 'learner', 'LC_ALL': 'C', **(inputs or {})},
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
        for inputs, cwd, expected in cases:
            if run([str(snapshot)], inputs, cwd) != (0, expected.encode(), b''):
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
