#!/usr/bin/env bash
set -euo pipefail
exec python3 - <<'PYVALIDATOR'
CHALLENGE = False
TASKS = ['Save exactly the ERROR-level lines from /opt/log-lab/application.log in original order to ~/workspace/errors.txt', 'Save exactly the ERROR-level lines from /opt/log-lab/application.log.1.gz in original order to ~/workspace/archive-errors.txt', 'Save only learnops-api.service journal messages of priority warning or more severe from 1000 through 1010 UTC on 2026-01-15 inclusive to ~/workspace/journal-errors.txt', 'Create ~/workspace/logrotate.conf for the absolute path to logs/app.log using daily, rotate 3, compress, delaycompress, missingok, notifempty, and create 0640 learner learner with no other directives', 'Force rotation with ~/workspace/logrotate.state so the original app.log content is preserved in app.log.1 or app.log.2.gz and a new empty learner-owned app.log has mode 0640', 'After the first rotation append only after-first-rotation plus a newline to app.log and force a second rotation so app.log.1 contains that marker, app.log.2.gz contains the original log, and the active log is empty']
from pathlib import Path
from collections import Counter
import datetime
import gzip
import json
import os
import pwd
import re
import shlex
import stat
import subprocess
import zlib

W = Path('/home/learner/workspace')
ANSWERS = json.loads(Path('/lesson/expected/answers.json').read_text())
ACTIVE = W / 'logs' / ('worker.log' if CHALLENGE else 'app.log')
CONFIG = W / ('rotation.conf' if CHALLENGE else 'logrotate.conf')
STATE = W / ('rotation.state' if CHALLENGE else 'logrotate.state')
MODE = 0o600 if CHALLENGE else 0o640
MARKER = b'retry-complete\n' if CHALLENGE else b'after-first-rotation\n'
ORIGINAL = ANSWERS['original'].encode()
LEARNER = pwd.getpwnam('learner')


def regular(path):
    return path.is_file() and not path.is_symlink() and not any(p.is_symlink() for p in path.parents)


def exact(path, data):
    return regular(path) and path.stat().st_size == len(data) and path.read_bytes() == data


def answer(filename, key):
    return exact(W / filename, ANSWERS[key].encode())


def policy_valid():
    if not regular(CONFIG) or CONFIG.stat().st_size > 8192:
        return False
    tokens = shlex.split(CONFIG.read_text(), comments=True)
    if tokens[:2] != [str(ACTIVE), '{'] or tokens[-1:] != ['}']:
        return False
    # Narrow exercise contract; reject scripts/includes/extra paths before
    # invoking the real tool as learner. This is not a general config parser.
    expected = {
        ('weekly' if CHALLENGE else 'daily',),
        ('rotate', '2' if CHALLENGE else '3'),
        ('compress',), ('nodelaycompress' if CHALLENGE else 'delaycompress',),
        ('missingok',), ('notifempty',),
        ('create', '0600' if CHALLENGE else '0640', 'learner', 'learner'),
    }
    directives = []
    i = 2
    while i < len(tokens) - 1:
        length = 4 if tokens[i] == 'create' else 2 if tokens[i] == 'rotate' else 1
        directive = tuple(tokens[i:i + length])
        if directive not in expected:
            return False
        directives.append(directive)
        i += length
    if Counter(directives) != Counter(expected):
        return False
    result = subprocess.run(
        ['/usr/sbin/runuser', '-u', 'learner', '--', '/usr/sbin/logrotate', '--debug', '--state', '/dev/null', str(CONFIG)],
        text=True, capture_output=True, timeout=8,
        env={'PATH': '/usr/sbin:/usr/bin:/sbin:/bin', 'LC_ALL': 'C', 'HOME': str(W.parent)},
    )
    return result.returncode == 0


def state_recorded():
    if not regular(STATE) or STATE.stat().st_size > 8192:
        return False
    lines = STATE.read_text().splitlines()
    if not lines or lines[0] != 'logrotate state -- version 2':
        return False
    entries = [line for line in lines[1:] if line.strip()]
    if len(entries) != 1:
        return False
    match = re.fullmatch(re.escape('"' + str(ACTIVE) + '" ') + r'(\d+)-(\d+)-(\d+)-(\d+):(\d+):(\d+)', entries[0])
    if not match:
        return False
    datetime.datetime(*map(int, match.groups()))
    return True


def active_ready():
    if not exact(ACTIVE, b''):
        return False
    st = ACTIVE.stat()
    return stat.S_IMODE(st.st_mode) == MODE and st.st_uid == LEARNER.pw_uid and st.st_gid == LEARNER.pw_gid


def archive(suffix, data, compressed=False):
    path = Path(str(ACTIVE) + suffix)
    if not regular(path) or path.stat().st_size > 1024 * 1024:
        return False
    if compressed:
        with gzip.open(path, 'rb') as f:
            return f.read(len(data) + 1) == data
    return exact(path, data)


def no_extra_archives(allowed):
    return {p.name for p in ACTIVE.parent.glob(ACTIVE.name + '.*')} == {ACTIVE.name + suffix for suffix in allowed}


def first_layout():
    if CHALLENGE:
        return archive('.1.gz', ORIGINAL, True) and no_extra_archives(['.1.gz'])
    return (archive('.1', ORIGINAL) and no_extra_archives(['.1'])
            and Path(str(ACTIVE) + '.1').stat().st_ino == ANSWERS['inode']
            and ACTIVE.stat().st_ino != ANSWERS['inode'])


def second_layout():
    newest = '.1.gz' if CHALLENGE else '.1'
    return archive(newest, MARKER, CHALLENGE) and archive('.2.gz', ORIGINAL, True) and no_extra_archives([newest, '.2.gz'])


def rotated():
    # Preserve credit for the original-log task even if the separate marker
    # task is wrong. Each task checks only the outcomes in its description.
    newest = '.1.gz' if CHALLENGE else '.1'
    retained = (archive('.2.gz', ORIGINAL, True)
                and regular(Path(str(ACTIVE) + newest))
                and no_extra_archives([newest, '.2.gz']))
    return policy_valid() and active_ready() and state_recorded() and (first_layout() or retained)


def rotated_twice():
    return policy_valid() and active_ready() and state_recorded() and second_layout()


if CHALLENGE:
    checks = [lambda: answer('incident-errors.txt', 'combined'), lambda: answer('incident-journal.txt', 'journal'), rotated, rotated_twice]
    hints = ['Search both text-log sources and write exact ERROR-level lines oldest source first.', 'Filter the binary journal by unit, UTC time window, and err priority; use message-only output.', 'Repair the policy, run real rotation with the specified state file, and preserve original content with the requested active-file permissions.', 'Use the exact marker between rotations; verify both gzip archives and the empty active log.']
else:
    checks = [lambda: answer('errors.txt', 'errors'), lambda: answer('archive-errors.txt', 'archive_errors'), lambda: answer('journal-errors.txt', 'journal'), policy_valid, rotated, rotated_twice]
    hints = ['Save only ERROR-level lines in their original order.', 'Search the gzip archive and save matching lines without filenames or line numbers.', 'Filter the binary journal by unit, UTC time window, and warning priority; use message-only output.', 'Use the specified absolute log path and exactly the requested directives; check logrotate debug output.', 'Run real rotation with the dedicated state file and inspect preserved content plus the new active file mode and ownership.', 'Append the exact marker once between two rotations; delaycompress keeps .1 plain and compresses .2.']
passed = 0
for i, (description, check, hint) in enumerate(zip(TASKS, checks, hints), 1):
    try:
        ok = check()
    except (OSError, ValueError, EOFError, zlib.error, subprocess.SubprocessError):
        ok = False
    passed += bool(ok)
    prefix = 'C' if CHALLENGE else 'T'
    print(f'TASK:{prefix}{i}:{description}:{"PASS" if ok else "FAIL"}:{"Correct" if ok else hint}')
print(f'\nResults: {passed} passed, {len(TASKS) - passed} failed')
print(('CHALLENGE' if CHALLENGE else 'LAB') + '_STATUS:' + ('COMPLETE' if passed == len(TASKS) else 'INCOMPLETE'))
raise SystemExit(0 if passed == len(TASKS) else 1)

PYVALIDATOR
