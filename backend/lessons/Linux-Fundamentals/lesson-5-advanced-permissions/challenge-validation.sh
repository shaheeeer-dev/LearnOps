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
LAB=/home/learner/workspace/advanced-review
review() { original review.txt && acl "$LAB/review.txt" 'user::rw-
user:reviewer:rw-
group::---
mask::rw-
other::---'; }
shared() { directory "$LAB/shared" && mode "$LAB/shared" 3770 && owner "$LAB/shared" learner:webteam && empty "$LAB/shared/new.txt" && owner "$LAB/shared/new.txt" learner:webteam; }
attributes() { original archive.txt && lsattr -d "$LAB/archive.txt" >/dev/null 2>&1 && ! nodump "$LAB/archive.txt"; }
check C1 'Give reviewer effective read-write access to review.txt with a named ACL and read-write mask; keep owner read-write and owning group and others with no access' review
check C2 'Set shared to group webteam and mode 3770; then create an empty shared/new.txt owned by learner with inherited group webteam' shared
check C3 'Remove the nodump attribute from archive.txt without changing its contents' attributes
if (( FAIL == 0 )); then echo 'CHALLENGE_STATUS:COMPLETE'; exit 0; fi
echo 'CHALLENGE_STATUS:INCOMPLETE'
exit 1
