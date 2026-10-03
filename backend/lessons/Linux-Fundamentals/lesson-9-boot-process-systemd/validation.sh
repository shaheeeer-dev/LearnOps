#!/usr/bin/env bash
set -euo pipefail
exec python3 - <<'PYVALIDATOR'
CHALLENGE = False
TASKS = ['Repair learnops-worker.service in the offline root with Type=simple, User=learner, ExecStart=/usr/bin/sleep 7200, Restart=on-failure, After=network.target, and WantedBy=multi-user.target', 'Enable the repaired learnops-worker.service for multi-user.target in the offline root', 'Disable learnops-retired.service in the offline root while keeping its supplied vendor unit unchanged', 'Mask learnops-debug.service in the offline root while keeping its supplied vendor unit unchanged', 'Set the offline root default target to multi-user.target', 'Create only learnops-reporter.service.d/override.conf under the offline root administrator unit directory, resetting ExecStart to /usr/bin/sleep 900 and setting Restart=on-failure while preserving the supplied vendor unit']
from pathlib import Path
import hashlib
import os
import subprocess

ROOT = Path('/home/learner/workspace/system-root')
ADMIN = 'etc/systemd/system/'
VENDOR = 'usr/lib/systemd/system/'
WORKER = 'learnops-collector.service' if CHALLENGE else 'learnops-worker.service'
RETIRED = 'learnops-legacy.service' if CHALLENGE else 'learnops-retired.service'
DURATION = '3600' if CHALLENGE else '7200'
REPORT_DURATION = '1200' if CHALLENGE else '900'


def regular(relative):
    path = ROOT / relative
    if not path.is_file() or path.is_symlink():
        return False
    return not any(p.is_symlink() for p in path.parents if p != Path('/'))


def baseline():
    entries = {}
    for line in Path('/lesson/expected/system-root.sha256').read_text().splitlines():
        digest, relative = line.split('  ', 1)
        entries[relative] = digest
    return entries


EXPECTED = baseline()


def intact(relative):
    return regular(relative) and hashlib.sha256((ROOT / relative).read_bytes()).hexdigest() == EXPECTED[relative]


def lookup_clean():
    # Do not let an extra higher-priority unit or global drop-in defeat the
    # settings inspected below. These fixtures intentionally use one drop-in.
    allowed = set(EXPECTED) | {
        ADMIN + WORKER,
        ADMIN + 'default.target',
        ADMIN + 'learnops-debug.service',
        ADMIN + 'learnops-reporter.service.d/override.conf',
    }
    for target in ['multi-user', 'graphical']:
        for name in [WORKER, RETIRED, 'learnops-debug.service', 'learnops-keeper.service', 'learnops-reporter.service']:
            allowed.add(ADMIN + target + '.target.wants/' + name)
    for path in ROOT.rglob('*'):
        if path.is_symlink() or path.is_file():
            if str(path.relative_to(ROOT)) not in allowed:
                return False
        elif not path.is_dir():
            return False
    return all(intact(name) for name in EXPECTED if not name.endswith('.service')) and os.access(ROOT / 'usr/bin/sleep', os.X_OK)


def tool(program, *args):
    # Verification does not execute services; run the parser as learner anyway.
    return subprocess.run(
        ['/usr/sbin/runuser', '-u', 'learner', '--', program, '--root=' + str(ROOT), *args],
        text=True, capture_output=True, timeout=8,
        env={'PATH': '/usr/sbin:/usr/bin:/sbin:/bin', 'LC_ALL': 'C', 'HOME': '/home/learner', 'SYSTEMD_COLORS': '0'},
    )


def state(unit):
    result = tool('/usr/bin/systemctl', 'is-enabled', unit)
    return result.stdout.strip()


def verified(unit):
    result = tool('/usr/bin/systemd-analyze', '--man=no', '--generators=no', 'verify', unit)
    return result.returncode == 0 and not result.stderr.strip()


def settings(relative):
    # This is a deliberately narrow exercise contract, not a systemd parser.
    # Real systemd verification below independently checks unit semantics.
    if not regular(relative):
        return {}
    section = None
    values = {}
    for raw in (ROOT / relative).read_text().splitlines():
        line = raw.strip()
        if not line or line.startswith(('#', ';')):
            continue
        if line.startswith('[') and line.endswith(']'):
            section = line[1:-1]
            continue
        if not section or '=' not in line or line.endswith('\\'):
            return {}
        key, value = line.split('=', 1)
        values.setdefault((section, key.strip()), []).append(' '.join(value.split()))
    return values


def worker_repaired():
    actual = settings(ADMIN + WORKER)
    description = actual.pop(('Unit', 'Description'), [])
    expected = {
        ('Unit', 'After'): ['network.target'],
        ('Service', 'Type'): ['simple'],
        ('Service', 'User'): ['learner'],
        ('Service', 'ExecStart'): ['/usr/bin/sleep ' + DURATION],
        ('Service', 'Restart'): ['on-failure'],
        ('Install', 'WantedBy'): ['multi-user.target'],
    }
    return actual == expected and len(description) <= 1 and verified(WORKER)


def installed_link(relative, destination):
    path = ROOT / relative
    if not path.is_symlink():
        return False
    target = os.readlink(path)
    # Absolute links are interpreted inside the destination root, not the host.
    candidate = ROOT / target.lstrip('/') if target.startswith('/') else path.parent / target
    return os.path.normpath(str(candidate)) == str(ROOT / destination)


def enabled(unit, origin):
    link = ADMIN + 'multi-user.target.wants/' + unit
    links = [str(p.relative_to(ROOT)) for p in ROOT.rglob(unit) if p.is_symlink() and p.parent.name.endswith(('.wants', '.requires'))]
    return state(unit) == 'enabled' and links == [link] and installed_link(link, origin + unit)


def worker_enabled():
    return worker_repaired() and enabled(WORKER, ADMIN)


def retired_disabled():
    return intact(VENDOR + RETIRED) and state(RETIRED) == 'disabled'


def debug_masked():
    path = ROOT / ADMIN / 'learnops-debug.service'
    return intact(VENDOR + 'learnops-debug.service') and path.is_symlink() and os.readlink(path) == '/dev/null' and state('learnops-debug.service') == 'masked'


def keeper_preserved():
    return intact(VENDOR + 'learnops-keeper.service') and enabled('learnops-keeper.service', VENDOR)


def default_selected():
    result = tool('/usr/bin/systemctl', 'get-default')
    return result.returncode == 0 and result.stdout.strip() == 'multi-user.target' and installed_link(ADMIN + 'default.target', VENDOR + 'multi-user.target')


def reporter_overridden():
    values = settings(ADMIN + 'learnops-reporter.service.d/override.conf')
    expected = {('Service', 'ExecStart'): ['', '/usr/bin/sleep ' + REPORT_DURATION], ('Service', 'Restart'): ['on-failure']}
    return intact(VENDOR + 'learnops-reporter.service') and values == expected and verified('learnops-reporter.service')


checks = [worker_enabled, lambda: retired_disabled() and debug_masked() and keeper_preserved(), reporter_overridden, default_selected] if CHALLENGE else [worker_repaired, worker_enabled, retired_disabled, debug_masked, default_selected, reporter_overridden]
hints = ([
    'Repair the collector definition and enable it under multi-user.target; enablement alone is insufficient.',
    'Disable legacy, mask debug, preserve the original vendor files and keep keeper enabled.',
    'Use the specified drop-in with an empty ExecStart reset before the replacement and keep the vendor file unchanged.',
    'Use systemctl --root with set-default multi-user.target.',
] if CHALLENGE else [
    'Match the required settings in the worker unit and check it with systemd-analyze verify.',
    'Repair the worker first, then enable it for multi-user.target in the offline root.',
    'Use disable; deleting or masking the vendor unit does not satisfy this task.',
    'Use mask so the administrator unit links to /dev/null; preserve the vendor file.',
    'Use systemctl --root with set-default multi-user.target.',
    'Keep the vendor file intact and use only the specified override with an empty ExecStart reset.',
])
passed = 0
try:
    clean = lookup_clean()
except (OSError, ValueError):
    clean = False
for i, (description, check, hint) in enumerate(zip(TASKS, checks, hints), 1):
    try:
        ok = clean and check()
    except (OSError, ValueError, subprocess.SubprocessError):
        ok = False
    if not clean:
        hint = 'Preserve the supplied targets and executable; remove extra unit overrides or unexpected files from the offline root.'
    passed += bool(ok)
    prefix = 'C' if CHALLENGE else 'T'
    print(f'TASK:{prefix}{i}:{description}:{"PASS" if ok else "FAIL"}:{"Correct" if ok else hint}')
print(f'\nResults: {passed} passed, {len(TASKS) - passed} failed')
print(('CHALLENGE' if CHALLENGE else 'LAB') + '_STATUS:' + ('COMPLETE' if passed == len(TASKS) else 'INCOMPLETE'))
raise SystemExit(0 if passed == len(TASKS) else 1)

PYVALIDATOR
