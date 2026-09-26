#!/usr/bin/env bash
set -u
PASS=0
FAIL=0
regular() { [[ -f "$1" && ! -L "$1" ]]; }
directory() { [[ -d "$1" && ! -L "$1" ]]; }
mode() { [[ $(stat -c %a "$1") == "$2" ]]; }
owner() { [[ $(stat -c '%U:%G' "$1") == "$2" ]]; }
original() { regular "$LAB/$1" && cmp -s "$LAB/$1" "/lesson/expected/${1##*/}"; }
acl() { [[ $(getfacl -cpE "$1" 2>/dev/null | sed '/^$/d') == "$2" ]]; }
empty() { regular "$1" && [[ ! -s "$1" ]]; }
nodump() { local flags; flags=$(lsattr -d "$1" 2>/dev/null) || return 1; [[ "${flags%% *}" == *d* ]]; }
check() {
 local id="$1" description="$2"; shift 2
 if "$@"; then printf 'TASK:%s:%s:PASS:Correct\n' "$id" "$description"; PASS=$((PASS+1))
 else printf 'TASK:%s:%s:FAIL:Check permissions, ACL entries and mask, ownership, attributes, and preserved contents.\n' "$id" "$description"; FAIL=$((FAIL+1)); fi
}
LAB=/home/learner/workspace/advanced-lab
report() { original report.txt && acl "$LAB/report.txt" 'user::rw-
user:reviewer:r--
group::---
mask::r--
other::---'; }
edit() { original edit.txt && acl "$LAB/edit.txt" 'user::rw-
user:reviewer:rw-
group::---
mask::rw-
other::---'; }
defaults() {
 directory "$LAB/drafts" && acl "$LAB/drafts" 'user::rwx
user:reviewer:r-x
group::---
mask::r-x
other::---
default:user::rwx
default:user:reviewer:r-x
default:group::---
default:mask::r-x
default:other::---' && empty "$LAB/drafts/new.txt" && { acl "$LAB/drafts/new.txt" 'user::rw-
user:reviewer:r-x
group::---
mask::r--
other::---' || acl "$LAB/drafts/new.txt" 'user::rw-
user:reviewer:r--
group::---
mask::r--
other::---'; }
}
team() { directory "$LAB/team" && mode "$LAB/team" 2770 && owner "$LAB/team" learner:webteam && empty "$LAB/team/new.txt" && owner "$LAB/team/new.txt" learner:webteam; }
sticky() { directory "$LAB/dropbox" && mode "$LAB/dropbox" 1777 && owner "$LAB/dropbox" root:root && original dropbox/teammate.txt && owner "$LAB/dropbox/teammate.txt" teammate:teammate; }
tool() { original tool && mode "$LAB/tool" 755 && owner "$LAB/tool" learner:learner; }
attributes() { original cache.txt && nodump "$LAB/cache.txt"; }
check T1 'In ~/workspace/advanced-lab, give reviewer read-only access to report.txt with a named ACL; keep owner read-write, owning group and others with no access, and mask read-only' report
check T2 'In ~/workspace/advanced-lab, repair edit.txt so reviewer has effective read-write access; keep owner read-write, owning group and others with no access' edit
check T3 'In ~/workspace/advanced-lab, set a default ACL on drafts granting reviewer read and traverse, owner full access, owning group and others no access, and mask read and traverse; then create an empty drafts/new.txt with effective reviewer read-only access' defaults
check T4 'In ~/workspace/advanced-lab, set team to group webteam and mode 2770, then create an empty team/new.txt owned by learner with inherited group webteam' team
check T5 'In ~/workspace/advanced-lab, set dropbox to mode 1777 while preserving its owner root and teammate.txt contents and ownership' sticky
check T6 'In ~/workspace/advanced-lab, remove setuid from tool so its mode is 755; preserve its contents and learner ownership' tool
check T7 'In ~/workspace/advanced-lab, set the nodump attribute on cache.txt without changing its contents' attributes
if (( FAIL == 0 )); then echo 'LAB_STATUS:COMPLETE'; exit 0; fi
echo 'LAB_STATUS:INCOMPLETE'
exit 1
