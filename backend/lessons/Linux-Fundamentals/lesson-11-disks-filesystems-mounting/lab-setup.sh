#!/usr/bin/env bash
set -euo pipefail
export LC_ALL=C
python3 - <<'PYSETUP'
CHALLENGE = False
from pathlib import Path
import os,pwd,subprocess,json
w=Path('/home/learner/workspace');src=Path('/opt/storage-lab');e=Path('/lesson/expected')
src.mkdir(parents=True,exist_ok=True);e.mkdir(parents=True,exist_ok=True);e.chmod(0o700)
def image(p,mib):
    with p.open('wb') as f: f.truncate(mib*1024*1024)
image(w/'disk.img',96)
image(w/('archive.img' if CHALLENGE else 'data.img'),400 if CHALLENGE else 32)
image(src/'reference.img',32)
subprocess.run(['mkfs.ext4','-q','-L','REFERENCE',str(src/'reference.img')],check=True)
(src/'reference.img').chmod(0o444)
root_type=subprocess.check_output(['findmnt','-n','-o','FSTYPE','--target','/'],text=True).strip()
(e/'answers.json').write_text(json.dumps({'reference_type':'ext4','root_type':root_type}))
if CHALLENGE:
    (w/'fstab').write_text('UUID=00000000-0000-0000-0000-000000000000 /home/learner/workspace/mnt/archive ext4 rw 0 2\n')
u=pwd.getpwnam('learner')
for p in w.iterdir():os.chown(p,u.pw_uid,u.pw_gid)
PYSETUP
printf '%s\n' 'Work in ~/workspace using only the provided regular image files.' 'Partition tables and filesystems are real. Mount configuration is an offline plan; this container does not perform new mounts.'
