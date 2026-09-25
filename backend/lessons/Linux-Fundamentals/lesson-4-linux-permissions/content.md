## Learning Objectives

After this lesson, you should be able to:

- Read owner, group, and others permissions.
- Explain how file permissions differ from directory permissions.
- Set permissions with numeric and symbolic `chmod`.
- Change ownership with `chown` and `chgrp`.
- Apply recursive changes carefully and choose a suitable `umask`.

## Owner, Group, and Others

Every Linux file and directory has an **owner**, an assigned **group**, and permission bits for three classes of users.

```bash
ls -l report.txt
```

Example output:

```text
-rw-r----- 1 learner webteam 24 Sep 26 10:00 report.txt
```

Here, `learner` is the owner and `webteam` is the group. Read the first ten characters as the file type followed by three permission groups:

```text
-     rw-     r--     ---
type  owner   group   others
```

| Class | Applies to | Symbol |
| --- | --- | --- |
| Owner | User whose ID owns the file | `u` |
| Group | Users in the file's assigned group | `g` |
| Others | Users who match neither owner nor group | `o` |
| All | All three classes when changing permissions | `a` |

For ordinary permission checks, Linux selects the owner bits if you own the file; otherwise it checks group membership, then others. These are **not** three chances to gain access: an owner denied by the owner bits does not fall back to the others bits. Administrator privileges and additional access-control mechanisms can affect this model.

A dash means that permission is absent. The `u` in `chmod` means the file's owner, not automatically the person typing the command.

## Read, Write, and Execute

| Permission | Regular file | Directory |
| --- | --- | --- |
| `r` — read | Read file contents | List entry names |
| `w` — write | Modify file contents | Add, remove, or rename entries, normally together with `x` |
| `x` — execute/search | Attempt to run it as a program | Traverse the directory and access known names inside |

### File permissions

A readable file is not necessarily executable. A text configuration normally needs no execute permission. Adding `x` does not turn arbitrary text into a valid program; scripts also need a suitable interpreter.

### Directory permissions

Directory `x` is called **search** or **traverse** permission. To reach `/opt/app/config.txt`, a user needs traversal permission on the directories along that path as well as the required permission on the file.

- `r` without `x` may let a user see names but not access the named files.
- `x` without `r` may let a user access a known filename but not list the directory.
- Creating and removing entries normally requires both `w` and `x` on the parent.

Deleting a file is primarily controlled by its **parent directory**, not the file's own write bit. A read-only file can still be deleted by someone allowed to modify its parent directory. Additional controls are covered in Advanced Permissions.

```bash
ls -ld shared
ls -l shared/report.txt
```

`ls -ld` inspects the directory itself; `ls -l shared` lists its contents.

---

## Numeric Permissions

Each class gets one digit. Add the values for the permissions you want: **read = 4, write = 2, execute = 1**.

For example, `6 = 4 + 2 = rw-`, and `5 = 4 + 1 = r-x`.

| Mode | Owner | Group | Others | Example use |
| --- | --- | --- | --- | --- |
| `600` | `rw-` | `---` | `---` | Private file |
| `640` | `rw-` | `r--` | `---` | Group-readable file |
| `644` | `rw-` | `r--` | `r--` | Publicly readable file |
| `700` | `rwx` | `---` | `---` | Private directory or program |
| `740` | `rwx` | `r--` | `---` | Script executable only by its owner |
| `750` | `rwx` | `r-x` | `---` | Directory or program accessible to its group |
| `770` | `rwx` | `rwx` | `---` | Group-writable directory |

```bash
chmod 640 report.txt
chmod 600 secrets.env
chmod 750 app
```

The digits are ordered **owner, group, others**. Modes are octal. Choose them from access requirements; a configuration containing secrets should not automatically be readable by everyone.

## Symbolic Permissions

Symbolic notation describes **who**, **which operation**, and **which permissions**.

| Operation | Meaning | Example |
| --- | --- | --- |
| `+` | Add permissions | `chmod u+x script.sh` |
| `-` | Remove permissions | `chmod g-w report.txt` |
| `=` | Assign exactly these permissions for the selected class | `chmod g=r report.txt` |

```bash
chmod u+x script.sh
chmod g-w report.txt
chmod u=rw,g=r,o= report.txt
chmod u=rwx,g=rx,o= app
```

For ordinary objects without special bits, the last two commands express `640` and `750`. An empty value such as `o=` removes all ordinary permissions for that class.

`chmod u+x` changes only one bit, preserving the rest. `chmod 740` sets the complete ordinary mode. Specify the class explicitly while learning: omitting it can make the result depend on the current `umask`.

Normally, the owner or a privileged user can change permissions. Being in the file's group does not by itself allow `chmod`.

---

## Ownership and Group Assignment

`chmod` sets access bits; `chown` and `chgrp` change who those bits apply to.

### `chown` — Change owner or owner and group

```bash
sudo chown deploy release.txt
sudo chown deploy:webteam release.txt
```

The first changes only the owner; the second changes both owner and group. Changing a file's owner normally requires administrator privileges.

### `chgrp` — Change the assigned group

```bash
chgrp webteam report.txt
```

An ordinary owner can generally assign a file to a group they belong to. Otherwise, an authorized administrator can use `sudo chgrp webteam report.txt`.

The accounts and groups used by the exercises are already provided. Creating accounts belongs in Users & Groups.

### Using `sudo`

`sudo` runs an authorized command with elevated privileges, normally as root. When it asks for a password, enter the lab password displayed beside the objectives; no characters appear while typing.

```bash
ls -l release.txt
sudo chown deploy:webteam release.txt
ls -l release.txt
```

After transferring ownership, you may need `sudo chmod` because you no longer own the file. Use elevated privileges only for commands that need them.

## Recursive Changes

`-R` applies a change to a directory and its contents, including nested entries.

```bash
sudo chown -R deploy:webteam release
chgrp -R webteam shared
```

Check the path with `pwd` and `ls` before a recursive change. Apply it only to the intended tree.

A blanket `chmod -R 750` also makes data files executable. A useful symbolic alternative is uppercase **`X`**:

```bash
chmod -R u=rwX,g=rX,o= webroot
```

`X` adds execute/search permission to directories and files that already have at least one execute bit. In a tree whose regular files are all non-executable, this gives directories `750` and files `640`. Already-executable files keep execute permissions with this expression.

Inspect the resulting tree rather than assuming one recursive mode suits every object. You can also set individual paths explicitly when different files need different modes.

---

## Default Permissions and `umask`

`umask` controls which permission bits are removed when a process creates a file or directory. It does not change existing objects and does not grant bits the application did not request.

Common commands request **`666` for regular files** and **`777` for directories**. The mask removes matching bits:

| Mask | Typical new file | Typical new directory |
| --- | --- | --- |
| `022` | `644` | `755` |
| `027` | `640` | `750` |
| `077` | `600` | `700` |

For `027`, owner permissions are unmasked, group write is removed, and all others bits are removed. Ordinary new files still lack execute bits because the creation mode did not request them.

**A mask removes bits; it is not ordinary subtraction.** Removing execute bits with mask `111` from requested mode `666` leaves `666` unchanged.

```bash
umask
umask 027
touch new-file.txt
mkdir new-directory
ls -l new-file.txt
ls -ld new-directory
```

`umask` without an argument prints the current mask, often as four digits such as `0027`. Both `027` and `0027` represent the same mask.

The change affects the current shell and processes it starts. Another terminal may have a different mask. It is not automatically a permanent system setting. To record it, use output redirection from Lesson 3:

```bash
umask > mask.txt
```

Use new names when testing: `touch` on an existing file updates timestamps, not permissions. Programs can request stricter modes, and default ACLs can affect creation behavior; ACLs belong in the next lesson.

## Common Mistakes

| Mistake | Correction |
| --- | --- |
| Using `777` for every error | Check owner, group, and the specific access needed |
| Making a directory `644` | Directories normally need `x` for traversal |
| Checking only a file's permissions | Inspect parent directories too |
| Expecting `chown` to change access bits | Use `chmod` for the mode |
| Using lowercase `x` recursively on data | Use conditional `X` when appropriate |
| Expecting `umask` to change existing files | Create new files to observe the default |

## Quick Reference

```bash
ls -l file.txt                    # Owner, group, and mode
ls -ld directory                  # Inspect the directory itself
chmod 640 file.txt                # Set an exact mode
chmod u+x script.sh               # Add owner execute
chmod u=rw,g=r,o= file.txt         # Symbolic mode 640
sudo chown deploy:webteam file.txt # Owner and group
chgrp webteam file.txt            # Group only
sudo chown -R deploy:webteam app  # Recursive ownership
chmod -R u=rwX,g=rX,o= app        # Conditional execute/search
umask 027                        # New files commonly 640, directories 750
umask                            # Display current mask
```
