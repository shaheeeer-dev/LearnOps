#!/usr/bin/env bash
set -euo pipefail
export LC_ALL=C
python3 - <<'PYVALIDATE'
CHALLENGE = False
TASKS = ['Save the summary output of du -s -B1 /opt/storage-admin/dataset to ~/workspace/usage.txt without modifying the dataset', 'Read /opt/storage-admin/reports/capacity.txt and save exactly one case=cause line for each case to ~/workspace/diagnosis.txt using causes blocks, inodes, or quota', 'Identify the learner-owned process holding the deleted ~/workspace/orphan.log, save only its PID to ~/workspace/holder-pid.txt, and stop that process to release its open file', 'Read /opt/storage-admin/reports/lvm.txt and save two separate sudo commands to ~/workspace/growth-plan.txt to extend the specified LV by the requested amount and then grow its filesystem; do not execute the plan', 'Grow ~/workspace/volume.img and its existing Ext4 filesystem from 32 to exactly 64 MiB, preserving the filesystem UUID and /keep.txt contents', 'Initialize the supplied 16 MiB ~/workspace/swap.img as swap labeled LABSWAP with mode 600, keeping it fully allocated and learner-owned; do not activate it', 'Read /opt/storage-admin/reports/health.txt and save only the disk identifier needing urgent investigation to ~/workspace/health-answer.txt']
from pathlib import Path
import json,subprocess,stat,shlex,pwd
w=Path('/home/learner/workspace');e=json.loads(Path('/lesson/expected/answers.json').read_text())
def regular(p):return p.is_file() and not p.is_symlink() and p.stat().st_nlink==1
def run(args):return subprocess.run(args,text=True,capture_output=True,timeout=15)
def read(name):
    p=w/name
    return p.read_text().strip() if regular(p) and p.stat().st_size<8192 else None
def probe(p):
    if not regular(p):return {}
    x=run(['blkid','-p','-o','export',str(p)])
    return dict(line.split('=',1) for line in x.stdout.splitlines() if '=' in line) if x.returncode==0 else {}
def usage():
    content=read('usage.txt')
    return content is not None and content.split()==[e['usage'],'/opt/storage-admin/dataset']
def diagnosis():
    content=read('diagnosis.txt')
    return content is not None and sorted(content.splitlines())==['case-a=blocks','case-b=inodes','case-c=quota']
def released():
    if read('holder-pid.txt')!=str(e['pid']):return False
    p=Path(f"/proc/{e['pid']}/stat")
    if not p.exists():return True
    fields=p.read_text().split(') ',1)[1].split()
    return fields[19]!=e['starttime'] or fields[0]=='Z'
def plan():
    content=read('growth-plan.txt')
    if content is None:return False
    lines=[shlex.split(line,comments=True) for line in content.splitlines()]
    lines=[line for line in lines if line]
    lv='/dev/vgarchive/lvstore' if CHALLENGE else '/dev/vgdata/lvapp'
    size='+512M' if CHALLENGE else '+256M'
    if len(lines)!=2:return False
    if len(lines[0])!=5 or lines[0][:2]!=['sudo','lvextend'] or lines[0][2] not in ['-L','--size'] or lines[0][3].upper()!=size or lines[0][4]!=lv:return False
    return lines[1]==(['sudo','xfs_growfs','/srv/archive'] if CHALLENGE else ['sudo','resize2fs',lv])
def grown():
    p=w/'volume.img';size=(96 if CHALLENGE else 64)*1024*1024
    if not regular(p) or p.stat().st_size!=size:return False
    info=probe(p)
    if info.get('TYPE')!='ext4' or info.get('UUID')!=e['uuid']:return False
    result=run(['dumpe2fs','-h',str(p)])
    if result.returncode:return False
    fields=dict(line.split(':',1) for line in result.stdout.splitlines() if ':' in line)
    if int(fields['Block count'].strip())*int(fields['Block size'].strip())!=size:return False
    if run(['e2fsck','-fn',str(p)]).returncode!=0:return False
    contents=run(['debugfs','-R','cat /keep.txt',str(p)])
    return contents.returncode==0 and contents.stdout==e['payload']
def swap():
    p=w/'swap.img';size=(32 if CHALLENGE else 16)*1024*1024
    if not regular(p):return False
    st=p.stat();info=probe(p)
    return (st.st_size==size and st.st_blocks*512>=size and stat.S_IMODE(st.st_mode)==0o600
        and st.st_uid==pwd.getpwnam('learner').pw_uid and info.get('TYPE')=='swap'
        and info.get('LABEL')==('REVIEWSWAP' if CHALLENGE else 'LABSWAP') and bool(info.get('UUID')))
def incident():
    content=read('incident-answer.txt')
    return content is not None and sorted(content.splitlines())==['health=disk-c','quota=hard-limit','raid=degraded']
checks=[grown,swap,plan,incident] if CHALLENGE else [usage,diagnosis,released,plan,grown,swap,lambda:read('health-answer.txt')=='disk-b']
passed=0
for i,(description,check) in enumerate(zip(TASKS,checks),1):
    try:ok=bool(check())
    except (OSError,ValueError,KeyError,IndexError,subprocess.TimeoutExpired):ok=False
    passed+=ok
    print(f"TASK:{'C' if CHALLENGE else 'T'}{i}:{description}:{'PASS' if ok else 'FAIL'}:{'Correct' if ok else 'Check the evidence, exact requested sizes, preserved data, and saved answers.'}")
complete=passed==len(TASKS)
print(('CHALLENGE' if CHALLENGE else 'LAB')+'_STATUS:'+('COMPLETE' if complete else 'INCOMPLETE'))
raise SystemExit(0 if complete else 1)
PYVALIDATE
