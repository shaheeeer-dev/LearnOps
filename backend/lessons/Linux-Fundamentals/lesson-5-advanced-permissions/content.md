## Learning Objectives

- Grant access to a named user or group with an Access Control List (ACL).
- Read effective permissions and understand the ACL mask.
- Set default ACLs for newly created files and directories.
- Explain setuid, setgid, and the sticky bit.
- Inspect and change supported file attributes with `lsattr` and `chattr`.

## When Ordinary Permissions Are Not Enough

Lesson 4 used one owner, one group, and permissions for others. Sometimes one extra person needs access without changing the owning group or making a file public. An **ACL** adds named user and group entries to that model.

Special permission bits solve different problems: executing a program with a particular identity, inheriting a directory's group, or controlling deletion in shared directories. File attributes add filesystem-specific behavior, such as preventing edits.

| Requirement | Tool or feature |
| --- | --- |
| Give one additional user read access | Named user ACL |
| Set inherited access for new objects | Default ACL |
| Keep new files in a shared group | Directory setgid |
| Restrict deletion in a shared directory | Sticky bit |
| Inspect immutable or append-only flags | `lsattr` |

These controls complement ordinary permissions. Always inspect the owner, group, and parent directories too.

## Reading an ACL

```bash
ls -l report.txt
getfacl report.txt
```

A `+` after the mode in `ls -l` commonly indicates an extended ACL. Example ACL output:

```text
# file: report.txt
# owner: learner
# group: learner
user::rw-
user:reviewer:r--
group::---
mask::r--
other::---
```

| Entry | Meaning |
| --- | --- |
| `user::rw-` | Owner permissions |
| `user:reviewer:r--` | Named user reviewer may read |
| `group::---` | Owning group's entry |
| `mask::r--` | Maximum access for named users and group entries |
| `other::---` | Access for users matching no earlier class |

The mask does not restrict the owner entry or others. A named user entry is selected before group entries; a denied named user does not fall through to others. Parent directories still need traversal permission.

The practice accounts `reviewer` and `teammate`, and group `webteam`, are provided by the exercises. Account creation is covered in Lesson 6.

## Adding and Removing ACL Entries

Use `setfacl -m` to add or modify an entry:

```bash
setfacl -m u:reviewer:r-- report.txt
setfacl -m g:webteam:rw- report.txt
getfacl report.txt
```

`u:name:permissions` selects a named user; `g:name:permissions` selects a named group. The file owner can normally modify its ACL; use authorized `sudo` for files you do not own.

```bash
setfacl -x u:reviewer report.txt
setfacl -b report.txt
```

`-x` removes the specified entry. `-b` removes extended ACL entries while retaining the base owner, owning group, and others entries; on a directory it also removes the default ACL. Use `setfacl -k directory` to remove only the default ACL, keeping its access ACL.

Changing access should not require changing a file's contents. Inspect the result after each adjustment.

## The ACL Mask and Effective Access

A named entry can request more access than its mask permits:

```text
user:reviewer:rw-             #effective:r--
mask::r--
```

The reviewer can read but cannot write. Both the entry **and** the mask must permit an operation.

```bash
setfacl -m m::rw- report.txt
getfacl report.txt
```

`setfacl` normally recalculates the mask when changing entries unless you supply a mask explicitly or use `-n`. Be aware that widening a mask can also enable permissions for other named users and groups.

With an extended ACL, the group triplet shown by `ls -l` represents the **mask**, not just `group::`. Running `chmod g-w report.txt` can therefore remove effective write access from a named user. Check `getfacl` when the ordinary listing does not explain an access failure.

**Check your understanding:** An entry says `rw-`, but its mask says `r--`. Would changing the file's owner fix the missing write access? No: first inspect and correct the entry and mask that apply to the intended user.

## Default ACLs: Access for New Objects

An **access ACL** controls the object itself. A **default ACL** on a directory supplies the starting ACL for objects created inside it.

```bash
setfacl -m d:u::rwx,d:u:reviewer:r-x,d:g::---,d:m::r-x,d:o::--- drafts
getfacl drafts
touch drafts/new.txt
getfacl drafts/new.txt
```

Entries beginning with `default:` apply to inheritance. This example gives the reviewer read access to typical new files and read/traverse access to new directories. It does not automatically grant access to the parent `drafts` directory: set an appropriate access ACL there too.

```bash
setfacl -m u:reviewer:r-x drafts
```

Important details:

- Existing children do not change when you add a default ACL.
- New subdirectories inherit a default ACL as well as an access ACL.
- The creating program's requested mode still limits inherited permissions. Ordinary `touch` files do not gain execute access merely because the default ACL contains `x`.
- When a default ACL exists, Linux derives permissions from it and the requested creation mode instead of simply applying the shell's `umask` calculation.

Use `getfacl` to check **effective** permissions on new files; an inherited named entry can retain `x` while the file's mask removes its effect.

## Three Special Permission Bits

Special bits appear before the ordinary three numeric digits.

| Bit | Value | Symbolic command | Main use |
| --- | --- | --- | --- |
| Setuid | `4` | `chmod u+s program` | Executable uses its owner's effective user ID |
| Setgid | `2` | `chmod g+s directory` | New children inherit directory's group |
| Sticky | `1` | `chmod +t directory` | Restricts who may remove or rename entries |

### Setuid: Executable Identity

A mode such as `4755` includes setuid. On a supported executable, it changes the effective user ID during execution; it does not automatically mean root unless root owns the program.

```bash
ls -l /usr/bin/passwd
chmod u-s tool
```

Lowercase `s` occupies the owner's execute position when both setuid and owner execute are set. Uppercase `S` means setuid is present without that execute bit.

Do not add setuid to arbitrary programs. Linux ignores setuid bits on shell scripts, and container restrictions or mount options can suppress the behavior. The exercise removes an unnecessary setuid bit from a harmless learner-owned binary; it does not create a privileged shell.

### Setgid: Shared Group Ownership

```bash
sudo chgrp webteam team
sudo chmod 2770 team
touch team/new.txt
ls -ld team
ls -l team/new.txt
```

New children inherit `webteam`; new subdirectories also inherit setgid. Existing children keep their groups. Use `sudo chmod` to set setgid when you do not belong to the assigned group; otherwise the bit may be cleared. Setgid does **not** guarantee group write permission: ordinary modes, `umask`, or default ACLs still determine access.

On an executable file, setgid instead changes the effective group identity. `s` or `S` appears in the group execute position. Remove it with `chmod g-s path`.

### Sticky Bit: Shared Directory Deletion

In a writable shared directory, one user could ordinarily remove another user's file. The sticky bit restricts removal and renaming to the file owner, directory owner, or a suitably privileged process.

```bash
chmod 1777 dropbox
ls -ld dropbox
chmod -t dropbox
```

The usual `/tmp` mode is `1777`, displayed as `drwxrwxrwt`. Lowercase `t` includes others execute; uppercase `T` lacks it. Sticky does not prevent reading or editing contents when the file's own permissions allow those operations.

You can combine bits: `3770` combines setgid and sticky with ordinary mode `770`.

## File Attributes: `lsattr` and `chattr`

File attributes are separate from `rwx` and ACLs.

```bash
lsattr config.txt
```

| Attribute | Meaning |
| --- | --- |
| `i` — immutable | Prevents ordinary modification, deletion, and renaming until cleared |
| `a` — append-only | Allows appending rather than overwriting existing contents |
| `d` — nodump | Marks a file for omission by backup tools that honor this flag |

On a suitable Linux filesystem with the required privilege:

```bash
sudo chattr +i config.txt
lsattr config.txt
sudo chattr -i config.txt
sudo chattr +a events.log
sudo chattr -a events.log
```

Even root must clear an immutable flag before ordinary edits. Setting or clearing `i` and `a` requires the Linux immutable capability; `sudo` inside a restricted container does not automatically provide it. Filesystem support also varies.

The browser exercises use the supported **nodump** flag to practice real attribute changes without granting that extra capability:

```bash
chattr +d cache.txt
lsattr cache.txt
chattr -d cache.txt
```

Nodump does not make a file read-only and does not exclude it from every backup program. Do not replace a failed attribute operation with `chmod 777`; inspect the filesystem and available privileges.

## Common Mistakes

| Mistake | Correction |
| --- | --- |
| Named ACL says write but access fails | Inspect its mask and parent traversal |
| Treating the ACL mask as `umask` | ACL mask limits current access; `umask` concerns creation |
| Expecting default ACLs to fix old files | Inspect or update existing objects separately |
| Expecting setgid to grant group write | Set the required ordinary or ACL permissions too |
| Expecting sticky to stop file edits | Sticky governs removal and renaming of entries |
| Assuming every `chattr` flag works in containers | Check filesystem support and capabilities |

## Quick Reference

```bash
getfacl file.txt                  # Inspect ACL and effective rights
setfacl -m u:reviewer:r-- file.txt # Grant named-user read access
setfacl -m m::rw- file.txt         # Set the access ACL mask
setfacl -x u:reviewer file.txt     # Remove one named entry
setfacl -b file.txt               # Remove extended ACLs
setfacl -k directory              # Remove default ACL
chmod u-s program                # Remove setuid
chmod 2770 shared                # Setgid, owner/group full access
chmod 1777 dropbox               # Shared directory with sticky bit
lsattr file.txt                  # Inspect file attributes
chattr +d file.txt                # Set nodump
chattr -d file.txt                # Clear nodump
```

Further reference: [ACLs](https://man7.org/linux/man-pages/man5/acl.5.html), [setfacl](https://man7.org/linux/man-pages/man1/setfacl.1.html), and [chattr](https://man7.org/linux/man-pages/man1/chattr.1.html).
