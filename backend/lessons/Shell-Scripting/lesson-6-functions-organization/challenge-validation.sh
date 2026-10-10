#!/usr/bin/env bash
set -euo pipefail
exec python3 - <<'PYVALIDATOR'
CHALLENGE = True
LIBRARY = 'report-lib.sh'
APP = 'report.sh'
TASKS = ['Define render_row in report-lib.sh to accept a nonempty key and any value and print KEY=VALUE '
 'with status 0; invalid argument count or empty key prints invalid row on stderr and returns 2',
 'Define quiet valid_level in report-lib.sh to return 0 for one canonical decimal integer from 0 '
 'through 100 and 1 for all other input',
 'Create executable report.sh with main and a direct-execution guard, load sibling report-lib.sh '
 'inside main, accept name and level, validate both, and use render_row to print name=NAME then '
 'level=LEVEL; follow the specified errors and validation order']
CASES = {'render_row': [(['name', 'worker'], 'name=worker\n', '', 0),
                (['a b', ''], 'a b=\n', '', 0),
                (['  ', '*.log'], '  =*.log\n', '', 0),
                (['50%', 'path\\here'], '50%=path\\here\n', '', 0),
                ([], '', 'invalid row\n', 2),
                (['one'], '', 'invalid row\n', 2),
                (['', 'value'], '', 'invalid row\n', 2),
                (['a', 'b', 'c'], '', 'invalid row\n', 2)],
 'valid_level': [(['0'], '', '', 0),
                 (['1'], '', '', 0),
                 (['69'], '', '', 0),
                 (['70'], '', '', 0),
                 (['99'], '', '', 0),
                 (['100'], '', '', 0),
                 ([], '', '', 1),
                 (['1', '2'], '', '', 1),
                 (['101'], '', '', 1),
                 ([''], '', '', 1),
                 (['00'], '', '', 1),
                 (['01'], '', '', 1),
                 (['08'], '', '', 1),
                 (['-1'], '', '', 1),
                 (['+1'], '', '', 1),
                 ([' 1'], '', '', 1),
                 (['1 '], '', '', 1),
                 (['1.5'], '', '', 1),
                 (['2+3'], '', '', 1),
                 (['abc'], '', '', 1),
                 (['9999999999999999999999999'], '', '', 1),
                 (['$(id)'], '', '', 1)]}
APP_CASES = [(['worker', '0'], 'name=worker\nlevel=0\n', '', 0),
 (['nightly job', '100'], 'name=nightly job\nlevel=100\n', '', 0),
 (['*.log', '1'], 'name=*.log\nlevel=1\n', '', 0),
 (['  ', '70'], 'name=  \nlevel=70\n', '', 0),
 ([], '', 'usage error\n', 2),
 (['one'], '', 'usage error\n', 2),
 (['a', '1', 'x'], '', 'usage error\n', 2),
 (['', '1'], '', 'invalid name\n', 2),
 (['', 'invalid'], '', 'invalid name\n', 2),
 (['worker', '101'], '', 'invalid level\n', 2),
 (['worker', ''], '', 'invalid level\n', 2),
 (['worker', '00'], '', 'invalid level\n', 2),
 (['worker', '01'], '', 'invalid level\n', 2),
 (['worker', '08'], '', 'invalid level\n', 2),
 (['worker', '-1'], '', 'invalid level\n', 2),
 (['worker', '+1'], '', 'invalid level\n', 2),
 (['worker', ' 1'], '', 'invalid level\n', 2),
 (['worker', '1 '], '', 'invalid level\n', 2),
 (['worker', '1.5'], '', 'invalid level\n', 2),
 (['worker', '2+3'], '', 'invalid level\n', 2),
 (['worker', 'abc'], '', 'invalid level\n', 2),
 (['worker', '9999999999999999999999999'], '', 'invalid level\n', 2),
 (['worker', '$(id)'], '', 'invalid level\n', 2)]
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


def run(command, input_text="", cwd="/opt/function-practice"):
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

# Copy submissions before execution. Source only these copies in learner-owned
# child processes, never in the root validator or the learner's interactive shell.
files = {name: read_file(name) for name in [LIBRARY, APP]}
MARKER = b'__learnops_returned_to_caller__'
SOURCE_CHECK = r'''
label='caller label *'
lo_pwd=$PWD
source "$1"
lo_result=$?
[[ $lo_result -eq 0 && "$label" == 'caller label *' && "$PWD" == "$lo_pwd" ]] || exit 250
if [[ -n "$2" ]]; then declare -F "$2" >/dev/null || exit 250; fi
printf '%s' '__learnops_returned_to_caller__' >&2
'''
FUNCTION_CHECK = r'''
label='caller label *'
lo_pwd=$PWD
source "$1" || exit 250
shift
lo_function=$1
shift
declare -F "$lo_function" >/dev/null || exit 250
"$lo_function" "$@"
lo_result=$?
[[ "$label" == 'caller label *' && "$PWD" == "$lo_pwd" ]] || exit 250
printf '%s' '__learnops_returned_to_caller__' >&2
exit "$lo_result"
'''

with tempfile.TemporaryDirectory(prefix='learnops functions ') as directory:
    os.chmod(directory, 0o755)
    snapshots = {}
    for name, record in files.items():
        if record is None:
            continue
        data, mode = record
        if not data.startswith(b'#!/bin/bash\n') or b'\r' in data or b'\x00' in data:
            continue
        path = Path(directory) / name
        path.write_bytes(data)
        path.chmod(0o555)
        if run(['/bin/bash', '-n', str(path)]) == (0, b'', b''):
            snapshots[name] = path

    def quiet_source(name, required=''):
        return name in snapshots and run(['/bin/bash', '-c', SOURCE_CHECK, 'source-check', str(snapshots[name]), required]) == (0, b'', MARKER)

    def check_function(name, cases):
        if not quiet_source(LIBRARY, name):
            return False
        for args, out, err, status in cases:
            result = run(['/bin/bash', '-c', FUNCTION_CHECK, 'function-check', str(snapshots[LIBRARY]), name, *args])
            if result != (status, out.encode(), err.encode() + MARKER):
                return False
        # Repeat a successful invocation in the same shell, exercising reusable
        # state rather than only fresh-process calls.
        args, out, err, status = next(case for case in cases if case[3] == 0)
        twice = FUNCTION_CHECK.replace('"$lo_function" "$@"\nlo_result=$?', '"$lo_function" "$@"\nlo_first=$?\n"$lo_function" "$@"\nlo_result=$?\n[[ $lo_first -eq $lo_result ]] || exit 250')
        return run(['/bin/bash', '-c', twice, 'repeat-check', str(snapshots[LIBRARY]), name, *args]) == (status, out.encode() * 2, err.encode() * 2 + MARKER)

    def check_app():
        if APP not in snapshots or not files[APP][1] & stat.S_IXUSR:
            return False
        if not quiet_source(APP, 'main') or not quiet_source(LIBRARY):
            return False
        for cwd in ['/opt/function-practice', '/opt/function-practice/other directory']:
            for args, out, err, status in APP_CASES:
                if run([str(snapshots[APP]), *args], cwd=cwd) != (status, out.encode(), err.encode()):
                    return False
        # Swap only the protected library copy to verify actual delegation and
        # sibling loading, instead of accepting duplicated hardcoded behavior.
        original = snapshots[LIBRARY].read_bytes()
        try:
            if not CHALLENGE:
                stub = '#!/bin/bash\n'
                for name in CASES:
                    stub += name + '() { printf "%s\\n" delegated "$#"; printf "<%s>\\n" "$@"; return 7; }\n'
                snapshots[LIBRARY].write_text(stub)
                for action in ['greet', 'port', 'sum', 'tag']:
                    if run([str(snapshots[APP]), action, 'a b', '']) != (7, b'delegated\n2\n<a b>\n<>\n', b''):
                        return False
            else:
                snapshots[LIBRARY].write_text('#!/bin/bash\nvalid_level() { return 0; }\nrender_row() { printf "delegated %s=%s\\n" "$1" "$2"; }\n')
                if run([str(snapshots[APP]), 'worker', '50']) != (0, b'delegated name=worker\ndelegated level=50\n', b''):
                    return False
                snapshots[LIBRARY].write_text('#!/bin/bash\nvalid_level() { return 1; }\nrender_row() { printf "unexpected\\n"; }\n')
                if run([str(snapshots[APP]), 'worker', '50']) != (2, b'', b'invalid level\n'):
                    return False
        finally:
            snapshots[LIBRARY].write_bytes(original)
        return True

    checks = [(lambda name=name, cases=cases: check_function(name, cases)) for name, cases in CASES.items()]
    checks.append(check_app)
    passed = 0
    for i, (description, check) in enumerate(zip(TASKS, checks), 1):
        try:
            ok = check()
        except (OSError, ValueError, StopIteration, subprocess.SubprocessError):
            ok = False
        passed += bool(ok)
        detail = 'Correct' if ok else 'Requirements not met. Check sourcing, function arguments, caller state, output, status, and sibling loading.'
        print(f'TASK:{"C" if CHALLENGE else "T"}{i}:{description}:{"PASS" if ok else "FAIL"}:{detail}')
    print(('CHALLENGE' if CHALLENGE else 'LAB') + '_STATUS:' + ('COMPLETE' if passed == len(TASKS) else 'INCOMPLETE'))
    raise SystemExit(0 if passed == len(TASKS) else 1)

PYVALIDATOR
