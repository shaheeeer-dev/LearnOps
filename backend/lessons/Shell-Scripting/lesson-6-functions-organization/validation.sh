#!/usr/bin/env bash
set -euo pipefail
exec python3 - <<'PYVALIDATOR'
CHALLENGE = False
LIBRARY = 'functions.sh'
APP = 'app.sh'
TASKS = ['Define greet_name in functions.sh to accept one nonempty argument and print Hello, VALUE! with '
 'status 0; invalid input prints invalid name on stderr and returns 2',
 'Define quiet is_port in functions.sh to return 0 for one canonical decimal port from 1 through '
 '65535 and 1 for all other input',
 'Define sum_values in functions.sh to print the total of canonical decimal arguments from 0 '
 'through 99, including 0 for no arguments; invalid input prints invalid number on stderr and '
 'returns 2 with no stdout',
 'Define render_tag in functions.sh to print its one argument followed by _tag using local label '
 'and preserving the caller label; wrong count prints invalid arguments on stderr and returns 2',
 'Create executable app.sh with main and a direct-execution guard, load sibling functions.sh '
 'inside main, dispatch greet, port, sum, and tag with remaining arguments unchanged, and preserve '
 'each result; unknown or missing command prints usage error on stderr and returns 2']
CASES = {'greet_name': [(['worker'], 'Hello, worker!\n', '', 0),
                (['nightly job'], 'Hello, nightly job!\n', '', 0),
                (['  '], 'Hello,   !\n', '', 0),
                (['*.log'], 'Hello, *.log!\n', '', 0),
                (['50% $HOME'], 'Hello, 50% $HOME!\n', '', 0),
                ([], '', 'invalid name\n', 2),
                ([''], '', 'invalid name\n', 2),
                (['a', 'b'], '', 'invalid name\n', 2)],
 'is_port': [(['1'], '', '', 0),
             (['80'], '', '', 0),
             (['443'], '', '', 0),
             (['65534'], '', '', 0),
             (['65535'], '', '', 0),
             ([], '', '', 1),
             (['1', '2'], '', '', 1),
             (['0'], '', '', 1),
             (['65536'], '', '', 1),
             (['99999'], '', '', 1),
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
             (['$(id)'], '', '', 1)],
 'sum_values': [([], '0\n', '', 0),
                (['0'], '0\n', '', 0),
                (['0', '0'], '0\n', '', 0),
                (['1', '2', '3'], '6\n', '', 0),
                (['99', '99'], '198\n', '', 0),
                (['9', '9', '9', '9', '9', '9', '9', '9', '9', '9', '9', '9'], '108\n', '', 0),
                (['100'], '', 'invalid number\n', 2),
                (['2', '', '4'], '', 'invalid number\n', 2),
                (['2', '00', '4'], '', 'invalid number\n', 2),
                (['2', '01', '4'], '', 'invalid number\n', 2),
                (['2', '08', '4'], '', 'invalid number\n', 2),
                (['2', '-1', '4'], '', 'invalid number\n', 2),
                (['2', '+1', '4'], '', 'invalid number\n', 2),
                (['2', ' 1', '4'], '', 'invalid number\n', 2),
                (['2', '1 ', '4'], '', 'invalid number\n', 2),
                (['2', '1.5', '4'], '', 'invalid number\n', 2),
                (['2', '2+3', '4'], '', 'invalid number\n', 2),
                (['2', 'abc', '4'], '', 'invalid number\n', 2),
                (['2', '9999999999999999999999999', '4'], '', 'invalid number\n', 2),
                (['2', '$(id)', '4'], '', 'invalid number\n', 2)],
 'render_tag': [([''], '_tag\n', '', 0),
                (['api'], 'api_tag\n', '', 0),
                (['a b'], 'a b_tag\n', '', 0),
                (['*.log'], '*.log_tag\n', '', 0),
                (['50% \\ data'], '50% \\ data_tag\n', '', 0),
                ([], '', 'invalid arguments\n', 2),
                (['a', 'b'], '', 'invalid arguments\n', 2)]}
APP_CASES = [(['greet', 'worker'], 'Hello, worker!\n', '', 0),
 (['greet', 'nightly job'], 'Hello, nightly job!\n', '', 0),
 (['greet', '  '], 'Hello,   !\n', '', 0),
 (['greet', '*.log'], 'Hello, *.log!\n', '', 0),
 (['greet', '50% $HOME'], 'Hello, 50% $HOME!\n', '', 0),
 (['greet'], '', 'invalid name\n', 2),
 (['greet', ''], '', 'invalid name\n', 2),
 (['greet', 'a', 'b'], '', 'invalid name\n', 2),
 (['port', '1'], '', '', 0),
 (['port', '80'], '', '', 0),
 (['port', '443'], '', '', 0),
 (['port', '65534'], '', '', 0),
 (['port', '65535'], '', '', 0),
 (['port'], '', '', 1),
 (['port', '1', '2'], '', '', 1),
 (['port', '0'], '', '', 1),
 (['port', '65536'], '', '', 1),
 (['port', '99999'], '', '', 1),
 (['port', ''], '', '', 1),
 (['port', '00'], '', '', 1),
 (['port', '01'], '', '', 1),
 (['port', '08'], '', '', 1),
 (['port', '-1'], '', '', 1),
 (['port', '+1'], '', '', 1),
 (['port', ' 1'], '', '', 1),
 (['port', '1 '], '', '', 1),
 (['port', '1.5'], '', '', 1),
 (['port', '2+3'], '', '', 1),
 (['port', 'abc'], '', '', 1),
 (['port', '9999999999999999999999999'], '', '', 1),
 (['port', '$(id)'], '', '', 1),
 (['sum'], '0\n', '', 0),
 (['sum', '0'], '0\n', '', 0),
 (['sum', '0', '0'], '0\n', '', 0),
 (['sum', '1', '2', '3'], '6\n', '', 0),
 (['sum', '99', '99'], '198\n', '', 0),
 (['sum', '9', '9', '9', '9', '9', '9', '9', '9', '9', '9', '9', '9'], '108\n', '', 0),
 (['sum', '100'], '', 'invalid number\n', 2),
 (['sum', '2', '', '4'], '', 'invalid number\n', 2),
 (['sum', '2', '00', '4'], '', 'invalid number\n', 2),
 (['sum', '2', '01', '4'], '', 'invalid number\n', 2),
 (['sum', '2', '08', '4'], '', 'invalid number\n', 2),
 (['sum', '2', '-1', '4'], '', 'invalid number\n', 2),
 (['sum', '2', '+1', '4'], '', 'invalid number\n', 2),
 (['sum', '2', ' 1', '4'], '', 'invalid number\n', 2),
 (['sum', '2', '1 ', '4'], '', 'invalid number\n', 2),
 (['sum', '2', '1.5', '4'], '', 'invalid number\n', 2),
 (['sum', '2', '2+3', '4'], '', 'invalid number\n', 2),
 (['sum', '2', 'abc', '4'], '', 'invalid number\n', 2),
 (['sum', '2', '9999999999999999999999999', '4'], '', 'invalid number\n', 2),
 (['sum', '2', '$(id)', '4'], '', 'invalid number\n', 2),
 (['tag', ''], '_tag\n', '', 0),
 (['tag', 'api'], 'api_tag\n', '', 0),
 (['tag', 'a b'], 'a b_tag\n', '', 0),
 (['tag', '*.log'], '*.log_tag\n', '', 0),
 (['tag', '50% \\ data'], '50% \\ data_tag\n', '', 0),
 (['tag'], '', 'invalid arguments\n', 2),
 (['tag', 'a', 'b'], '', 'invalid arguments\n', 2),
 ([], '', 'usage error\n', 2),
 ([''], '', 'usage error\n', 2),
 (['unknown'], '', 'usage error\n', 2),
 (['GREET'], '', 'usage error\n', 2),
 (['*'], '', 'usage error\n', 2)]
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
