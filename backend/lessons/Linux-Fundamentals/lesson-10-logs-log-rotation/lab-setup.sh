#!/usr/bin/env bash
set -euo pipefail
export LC_ALL=C
python3 - <<'PYSETUP'
CHALLENGE = False
from pathlib import Path
import datetime, gzip, json, os, pwd, subprocess
w=Path('/home/learner/workspace'); src=Path('/opt/log-lab'); expected=Path('/lesson/expected')
src.mkdir(parents=True,exist_ok=True);expected.mkdir(parents=True,exist_ok=True);expected.chmod(0o700)
(w/'logs').mkdir(parents=True,exist_ok=True)
name='worker' if CHALLENGE else 'application'
current=(
'2026-01-15T11:02:00Z INFO job=j17 accepted\n2026-01-15T11:03:00Z ERROR job=j17 retry-exhausted\n2026-01-15T11:04:00Z WARN job=j18 retry-scheduled\n2026-01-15T11:05:00Z ERROR job=j19 output-denied\n'
if CHALLENGE else
'2026-01-15T10:02:00Z INFO request=r42 retry-started\n2026-01-15T10:03:00Z ERROR request=r42 retry-exhausted\n2026-01-15T10:04:00Z WARN request=r43 slow-response\n2026-01-15T10:05:00Z ERROR request=r44 upstream-unavailable\n')
archive=(
'2026-01-15T10:57:00Z INFO job=j17 queued\n2026-01-15T10:58:00Z ERROR job=j17 storage-timeout\n2026-01-15T10:59:00Z INFO job=j16 complete\n'
if CHALLENGE else
'2026-01-15T09:57:00Z INFO request=r41 complete\n2026-01-15T09:58:00Z ERROR request=r42 database-timeout\n2026-01-15T09:59:00Z INFO request=r42 retry-scheduled\n')
(src/(name+'.log')).write_text(current)
(src/(name+'.log.1.gz')).write_bytes(gzip.compress(archive.encode(),mtime=0))
errors=lambda s: ''.join(line+'\n' for line in s.splitlines() if line.split()[1]=='ERROR')
unit='learnops-worker.service' if CHALLENGE else 'learnops-api.service'
hour='11' if CHALLENGE else '10'
messages=['Worker storage unavailable','Worker retry budget exhausted'] if CHALLENGE else ['API connection pool saturated','API database timeout']
records=[
('2026-01-14 08:00:00',3,unit,'Previous boot incident','1'*32),
(f'2026-01-15 {hour}:00:00',3 if CHALLENGE else 4,unit,messages[0],'2'*32),
(f'2026-01-15 {hour}:02:00',6,unit,'Routine progress update','2'*32),
(f'2026-01-15 {hour}:03:00',2,'learnops-other.service','Unrelated service failure','2'*32),
(f'2026-01-15 {hour}:04:00',4,unit,'Additional warning below challenge threshold' if CHALLENGE else 'Routine low-priority detail','2'*32),
(f'2026-01-15 {hour}:10:00',3,unit,messages[1],'2'*32),
(f'2026-01-15 {hour}:11:00',3,unit,'Outside incident window','2'*32),
]
# In the standard exercise this extra record is informational, not warning.
if not CHALLENGE:
    item=list(records[4]);item[1]=6;records[4]=tuple(item)
export=[]
for i,(when,priority,service,message,boot) in enumerate(records):
    timestamp=int(datetime.datetime.fromisoformat(when).replace(tzinfo=datetime.timezone.utc).timestamp()*1_000_000)
    export.append(f'__REALTIME_TIMESTAMP={timestamp}\n__MONOTONIC_TIMESTAMP={i*1_000_000}\n_BOOT_ID={boot}\n_MACHINE_ID=0123456789abcdef0123456789abcdef\n_HOSTNAME=training\n_SYSTEMD_UNIT={service}\nSYSLOG_IDENTIFIER=learnops\nPRIORITY={priority}\nMESSAGE={message}\n\n')
result=subprocess.run(['/usr/lib/systemd/systemd-journal-remote','--output='+str(src/'events.journal'),'--split-mode=none','--seal=no','-'],input=''.join(export),text=True,capture_output=True)
if result.returncode:
    raise RuntimeError(result.stderr)
for p in src.iterdir(): p.chmod(0o644)
active=w/'logs'/('worker.log' if CHALLENGE else 'app.log')
active.write_text(current);active.chmod(0o644)
if CHALLENGE:
    (w/'rotation.conf').write_text(str(active)+' {\n    daily\n    rotate 0\n    nocompress\n    ifempty\n    create 0644 learner learner\n}\n')
answers={'errors':errors(current),'archive_errors':errors(archive),'combined':errors(archive)+errors(current),'journal':'\n'.join(messages)+'\n','original':current,'inode':active.stat().st_ino}
(expected/'answers.json').write_text(json.dumps(answers))
uid=pwd.getpwnam('learner').pw_uid;gid=pwd.getpwnam('learner').pw_gid
for base,dirs,files in os.walk(w):
    os.chown(base,uid,gid)
    for f in files: os.chown(Path(base)/f,uid,gid)

PYSETUP
printf '%s\n' 'Logs & Log Rotation — standard lab'
printf '%s\n' 'Sources under /opt/log-lab are synthetic, read-only training evidence. The journal is a real binary journal.'
printf '%s\n' 'Work as learner without sudo. Rotate only the writable log under ~/workspace/logs.'
printf '%s\n' 'Use a separate state file in ~/workspace. Debug mode changes nothing; force performs a real rotation.'
printf '%s\n' 'Do exactly two rotations with the required marker between them. Start a fresh lab if you need to reset.'
printf '%s\n' '1. Save exactly the ERROR-level lines from /opt/log-lab/application.log in original order to ~/workspace/errors.txt'
printf '%s\n' '2. Save exactly the ERROR-level lines from /opt/log-lab/application.log.1.gz in original order to ~/workspace/archive-errors.txt'
printf '%s\n' '3. Save only learnops-api.service journal messages of priority warning or more severe from 1000 through 1010 UTC on 2026-01-15 inclusive to ~/workspace/journal-errors.txt'
printf '%s\n' '4. Create ~/workspace/logrotate.conf for the absolute path to logs/app.log using daily, rotate 3, compress, delaycompress, missingok, notifempty, and create 0640 learner learner with no other directives'
printf '%s\n' '5. Force rotation with ~/workspace/logrotate.state so the original app.log content is preserved in app.log.1 or app.log.2.gz and a new empty learner-owned app.log has mode 0640'
printf '%s\n' '6. After the first rotation append only after-first-rotation plus a newline to app.log and force a second rotation so app.log.1 contains that marker, app.log.2.gz contains the original log, and the active log is empty'
