#!/usr/bin/env bash
set -euo pipefail
export LC_ALL=C
python3 - <<'PYSETUP'
CHALLENGE = False
from pathlib import Path
import os,pwd,subprocess,json,time
w=Path('/home/learner/workspace');src=Path('/opt/storage-admin');reports=src/'reports';e=Path('/lesson/expected')
reports.mkdir(parents=True,exist_ok=True);e.mkdir(parents=True,exist_ok=True);e.chmod(0o700)
u=pwd.getpwnam('learner')
def run(args):return subprocess.run(args,check=True,capture_output=True,text=True)
image=w/'volume.img'
with image.open('wb') as f:f.truncate((48 if CHALLENGE else 32)*1024*1024)
run(['mkfs.ext4','-q','-L','PRESERVE',str(image)])
payload='Keep the archive evidence intact.\n' if CHALLENGE else 'Keep the application evidence intact.\n'
(e/'payload.txt').write_text(payload)
run(['debugfs','-w','-R','write /lesson/expected/payload.txt /keep.txt',str(image)])
uuid=run(['blkid','-p','-s','UUID','-o','value',str(image)]).stdout.strip()
# Fully allocate a disposable file rather than asking learners to activate sparse swap.
with (w/'swap.img').open('wb') as f:
    for _ in range(32 if CHALLENGE else 16):f.write(b'\0'*1024*1024)
(w/'swap.img').chmod(0o644)
answers={'uuid':uuid,'payload':payload}
if CHALLENGE:
    (reports/'lvm.txt').write_text('SYNTHETIC HOST REPORT — no corresponding host devices exist in this lab.\nPV /dev/vdc belongs to vgarchive.\nVG vgarchive has 1024 MiB free; extent size is 4 MiB.\nLV /dev/vgarchive/lvstore is 2048 MiB.\nFilesystem xfs is mounted at /srv/archive.\nRequest: add 512 MiB to this LV, then grow its filesystem.\n')
    (reports/'incident.txt').write_text('SYNTHETIC INCIDENT REPORT\nFilesystem /srv/archive has 40 GiB available and 500000 free inodes.\nUser archiver space usage 2048 MiB; hard limit 2048 MiB.\nRAID1 /dev/md0: expected devices 2, active devices 1; state clean, degraded; [U_].\nDisk disk-a: self-test completed without error; pending sectors 0.\nDisk disk-c: self-test read failure; pending sectors increased from 4 to 18.\n')
else:
    dataset=src/'dataset';dataset.mkdir()
    (dataset/'one.bin').write_bytes(b'A'*8192)
    (dataset/'two.bin').write_bytes(b'B'*16384)
    answers['usage']=run(['du','-s','-B1',str(dataset)]).stdout.strip().split()[0]
    (reports/'capacity.txt').write_text('SYNTHETIC CAPACITY REPORT — diagnose each case independently.\ncase-a: filesystem blocks 100% used, available 0; inodes 22% used; user quota below limits.\ncase-b: filesystem blocks 30% used; inode usage 100%, IFree 0; user quota below limits.\ncase-c: filesystem blocks 40% used; inodes 25% used; user usage 1024 MiB, hard quota 1024 MiB.\n')
    (reports/'lvm.txt').write_text('SYNTHETIC HOST REPORT — no corresponding host devices exist in this lab.\nPV /dev/vdb belongs to vgdata.\nVG vgdata has 512 MiB free; extent size is 4 MiB.\nLV /dev/vgdata/lvapp is 1024 MiB.\nFilesystem ext4 is mounted at /srv/app.\nRequest: add 256 MiB to this LV, then grow its filesystem.\n')
    (reports/'health.txt').write_text('SYNTHETIC DEVICE REPORT\ndisk-a: overall PASSED; self-test completed without error; pending sectors 0.\ndisk-b: overall PASSED; latest self-test read failure; pending sectors increased from 2 to 16.\nIdentify the disk needing urgent investigation despite its overall status.\n')
    holder=src/'hold-deleted.py'
    holder.write_text("import os,time\nf=open('/home/learner/workspace/orphan.log','wb')\nf.write(b'X'*1048576)\nf.flush()\nos.fsync(f.fileno())\nos.unlink(f.name)\nprint('ready',flush=True)\ntime.sleep(86400)\n")
    process=subprocess.Popen(['python3',str(holder)],user=u.pw_uid,group=u.pw_gid,start_new_session=True,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True)
    if process.stdout.readline().strip()!='ready':raise RuntimeError('Deleted-file holder did not start')
    process.stdout.close()
    answers['pid']=process.pid
    answers['starttime']=Path(f'/proc/{process.pid}/stat').read_text().split(') ',1)[1].split()[19]
for p in w.iterdir():os.chown(p,u.pw_uid,u.pw_gid)
(e/'answers.json').write_text(json.dumps(answers))
for base,dirs,files in os.walk(src):
    for name in files:(Path(base)/name).chmod(0o444)
    Path(base).chmod(0o555)
PYSETUP
printf '%s\n' 'Storage Administration — work in ~/workspace as learner.' 'Image and process exercises are real; reports under /opt/storage-admin/reports are synthetic host evidence.' 'Never run saved LVM commands here. Do not activate swap or modify host devices.' 'Grow the existing filesystem; do not reformat it.'
