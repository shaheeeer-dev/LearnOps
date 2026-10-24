#!/usr/bin/env bash
set -euo pipefail
export LC_ALL=C
python3 - <<'PYVALIDATE'
CHALLENGE = False
TASKS = ['Save only the filesystem type of /opt/storage-lab/reference.img to ~/workspace/reference-type.txt', 'Partition the supplied 96 MiB ~/workspace/disk.img using GPT with exactly one 64 MiB Linux filesystem partition starting at sector 2048 with 512-byte sectors', 'Create an Ext4 filesystem labeled LABDATA on the supplied 32 MiB ~/workspace/data.img', 'Create the empty directory ~/workspace/mnt/data as the planned mount point', 'Create ~/workspace/fstab with exactly one entry using the UUID of data.img, target /home/learner/workspace/mnt/data, type ext4, options defaults,nosuid,nodev, dump 0 and pass 2', 'Save only the filesystem type currently containing / to ~/workspace/root-type.txt using findmnt']
from pathlib import Path
import json,subprocess,stat
w=Path('/home/learner/workspace'); expected=json.loads(Path('/lesson/expected/answers.json').read_text())
def regular(p):
    return p.is_file() and not p.is_symlink() and p.stat().st_nlink==1
def run(args):
    return subprocess.run(args,text=True,capture_output=True,timeout=15)
def probe(p):
    if not regular(p): return {}
    result=run(['blkid','-p','-o','export',str(p)])
    return dict(line.split('=',1) for line in result.stdout.splitlines() if '=' in line) if result.returncode==0 else {}
def answer(name,value):
    p=w/name
    return regular(p) and p.stat().st_size<4096 and p.read_text().strip()==value
def partition():
    p=w/'disk.img'
    if not regular(p) or p.stat().st_size!=96*1024*1024:return False
    result=run(['sfdisk','--json',str(p)])
    if result.returncode:return False
    table=json.loads(result.stdout)['partitiontable']; parts=table.get('partitions',[])
    if len(parts)!=1:return False
    part=parts[0]
    return (table['label']==('dos' if CHALLENGE else 'gpt') and table['sectorsize']==512
        and part['start']==2048 and part['size']==(32 if CHALLENGE else 64)*2048
        and part['type'].lower()==('83' if CHALLENGE else '0fc63daf-8483-4772-8e79-3d69d8477de4'))
def filesystem():
    p=w/('archive.img' if CHALLENGE else 'data.img');info=probe(p)
    if not regular(p) or p.stat().st_size!=(400 if CHALLENGE else 32)*1024*1024:return False
    if info.get('TYPE')!=('xfs' if CHALLENGE else 'ext4') or info.get('LABEL')!=('ARCHIVE' if CHALLENGE else 'LABDATA') or not info.get('UUID'):return False
    if not CHALLENGE:return run(['e2fsck','-fn',str(p)]).returncode==0
    return run(['xfs_db','-r','-c','sb 0','-c','p magicnum',str(p)]).returncode==0

def target():
    parent=w/'mnt';p=parent/('archive' if CHALLENGE else 'data')
    return parent.is_dir() and not parent.is_symlink() and p.is_dir() and not p.is_symlink() and not any(p.iterdir())
def fstab():
    p=w/'fstab';info=probe(w/('archive.img' if CHALLENGE else 'data.img'))
    if not regular(p) or p.stat().st_size>8192 or not info.get('UUID'):return False
    rows=[line.split() for line in p.read_text().splitlines() if line.strip() and not line.lstrip().startswith('#')]
    if len(rows)!=1 or len(rows[0])!=6:return False
    source,mount,kind,opts,dump,check=rows[0]
    wanted={'ro','nosuid','nodev'} if CHALLENGE else {'defaults','nosuid','nodev'}
    return (source=='UUID='+info['UUID'] and mount==str(w/'mnt'/('archive' if CHALLENGE else 'data'))
        and kind==('xfs' if CHALLENGE else 'ext4') and set(opts.split(','))==wanted
        and len(opts.split(','))==len(wanted) and dump=='0' and check==('0' if CHALLENGE else '2')
        and filesystem() and target())
checks=[partition,filesystem,fstab] if CHALLENGE else [lambda:answer('reference-type.txt',expected['reference_type']),partition,filesystem,target,fstab,lambda:answer('root-type.txt',expected['root_type'])]
passed=0
for i,(description,check) in enumerate(zip(TASKS,checks),1):
    try:ok=bool(check())
    except (OSError,ValueError,KeyError,subprocess.TimeoutExpired):ok=False
    passed+=ok
    print(f"TASK:{'C' if CHALLENGE else 'T'}{i}:{description}:{'PASS' if ok else 'FAIL'}:{'Correct' if ok else 'Check the image metadata, saved answer, and mount-plan requirements.'}")
complete=passed==len(TASKS)
print(('CHALLENGE' if CHALLENGE else 'LAB')+'_STATUS:'+('COMPLETE' if complete else 'INCOMPLETE'))
raise SystemExit(0 if complete else 1)
PYVALIDATE
