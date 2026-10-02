## Learning Objectives

- Read Linux account records and distinguish user IDs from group IDs.
- Create, modify, and remove users and groups.
- Manage primary and supplementary group membership.
- Set passwords and distinguish password locking, password aging, and account expiration.
- Create service accounts with non-login shells.
- Use `su`, `sudo`, and `visudo`, including command-specific sudo rules.

## Users, Groups, and Numeric IDs

Lessons 4–5 explained how ownership and permissions control access. This lesson explains the identities behind those permissions.

Linux identifies a user by a **UID** and a group by a **GID**. Names such as `deploy` and `webteam` make these numbers readable. UID `0` is root. Ordinary users and service accounts use other IDs; their allocation ranges depend on the distribution and local configuration.

```bash
whoami                 # Current effective username
id                     # Identity and groups of this process
id deploy              # Account and group information for deploy
getent passwd deploy   # Resolve an account record
getent group webteam   # Resolve a group record
```

Example output after configuring an account (your numbers may differ):

```text
uid=1004(deploy) gid=1005(webteam) groups=1005(webteam),1002(reviewers)
```

`getent` consults the system's configured name services. Reading `/etc/passwd` directly shows local records only; centrally managed accounts may come from another source.

## Account Files

| File | Contains | Typical access |
| --- | --- | --- |
| `/etc/passwd` | Names, UIDs, primary GIDs, home paths, shells | Readable by everyone |
| `/etc/shadow` | Password hashes or lock markers, password aging, account expiration | Restricted |
| `/etc/group` | Group names, GIDs, explicit member lists | Readable by everyone |

A `/etc/passwd` record has seven colon-separated fields:

```text
deploy:x:1004:1005:Deployment account:/home/deploy:/bin/bash
```

| Field | Example | Meaning |
| --- | --- | --- |
| Username | `deploy` | Login name |
| Password placeholder | `x` | Password information is stored separately |
| UID | `1004` | User identity |
| GID | `1005` | Primary group identity |
| Comment | `Deployment account` | Descriptive information |
| Home | `/home/deploy` | Login home directory |
| Shell | `/bin/bash` | Program used for a shell login |

A group record such as `reviewers:x:1002:deploy` lists `deploy` as an explicit member. A user whose **primary** GID is the group's GID need not appear in that member list. Use `id USER` to check both kinds of membership.

Password hashes are not plaintext or reversibly encrypted passwords. Avoid displaying or copying shadow records unnecessarily; use `passwd -S` and `chage -l` to inspect status. Use account-management commands instead of editing these files by hand.

## Creating Users and Groups

Administrative changes require authorized root privileges. In these examples, `sudo` runs the command with those privileges.

```bash
sudo groupadd webteam
sudo useradd -m -s /bin/bash deploy
sudo passwd deploy
getent passwd deploy
ls -ld /home/deploy
```

| Option | Effect |
| --- | --- |
| `useradd -m` | Create the home directory, copying the configured skeleton files |
| `useradd -s /bin/bash` | Set the login shell explicitly |
| `useradd -g webteam` | Use an existing group as the primary group |
| `useradd -G reviewers` | Set supplementary groups at creation |
| `useradd -c "Deployment account"` | Set the comment field |

Without `-m`, home creation depends on local defaults. An account record naming a home path does not prove that directory exists. Inspect both the record and the directory ownership.

On Debian/Ubuntu, `adduser deploy` is a higher-level, usually interactive alternative. Its behavior and availability differ across distributions. `useradd` with explicit options makes the intended account properties clear.

`passwd` prompts for a new password without displaying it. Do not place plaintext passwords in command arguments. Creating an account does not automatically give it a usable password or sudo privileges.

## Primary and Supplementary Groups

A user has one primary group in its account record and can belong to several supplementary groups.

```bash
sudo usermod -g webteam deploy
sudo usermod -aG reviewers deploy
id deploy
id -gn deploy
id -nG deploy
```

`-g` changes the primary group. `-aG` appends supplementary memberships. `-G` without `-a` replaces the supplementary list, potentially removing access the user still needs. The target groups must already exist.

New files normally use the creating process's effective group. As Lesson 5 showed, a setgid parent directory can instead make them inherit its group.

Group changes do not rewrite the credentials of an already-running shell. A fresh login/session picks up the new groups. Compare `id` inside the user's session with `id deploy`, which queries account membership. Changing groups also does not fix every existing file's ownership.

To remove a supplementary membership:

```bash
sudo gpasswd -d deploy reviewers
```

This does not remove a primary group assignment. Change the primary group separately when needed.

## Modifying and Removing Accounts

```bash
sudo usermod -s /bin/bash deploy
sudo usermod -c "Deployment account" deploy
sudo groupmod -n ops legacyops
getent group ops
```

`groupmod -n` renames a group while retaining its numeric GID. Files still refer to that GID, so their displayed group name changes without rewriting their ownership.

Account renaming and home relocation are distinct operations:

```bash
sudo usermod -l release deploy
sudo usermod -d /home/release -m release
```

These are separate examples, not steps to run on every account. Stop the user's sessions/processes and plan related path changes before renaming or moving a real account.

Deletion also has two different outcomes:

```bash
sudo userdel retired       # Remove account; retain its home
sudo groupdel retiredteam  # Remove an unused group
```

`userdel -r retired` additionally removes the home and mail spool. Choose it only when that data should be deleted. Neither form searches all filesystems for every file belonging to the UID. Retained files may show a numeric owner after deletion; reassign or archive them deliberately before reusing IDs.

A group still used as someone's primary group cannot normally be deleted. Reassign affected accounts first. Group deletion does not delete files carrying that GID.

## Passwords, Locking, and Expiration

These settings solve different problems:

| Setting | Meaning | Inspect with |
| --- | --- | --- |
| Password lock | Disable use of the stored password | `sudo passwd -S USER` |
| Password aging | Control password lifetime and warnings | `sudo chage -l USER` |
| Account expiration | Set a date after which account access expires | `sudo chage -l USER` |

```bash
sudo passwd deploy
sudo passwd -S deploy
sudo usermod -L contractor
sudo usermod -U returning
```

On the Ubuntu lab, `passwd -S` reports `P` for a usable password, `L` for locked, and `NP` for no password. `passwd -l` and `passwd -u` are alternatives for locking and unlocking. Unlocking needs an existing usable hash; it does not create a password.

**A password lock is not complete account suspension.** SSH keys and existing sessions are separate. Offboarding also requires reviewing other authentication methods, active processes, and privileges.

```bash
sudo chage -M 90 -W 7 returning
sudo chage -l returning
```

This sets a maximum password age of 90 days and a 7-day warning period. These values are practice settings, not a universal password policy.

| Command | Effect |
| --- | --- |
| `sudo chage -d 0 USER` | Require a password change at the next applicable login |
| `sudo chage -E 2030-12-31 USER` | Set an account expiration date |
| `sudo chage -E -1 USER` | Remove account expiration |
| `sudo chage -I 7 USER` | Set inactivity allowance after password expiration |

Password lifetime is measured from the last password change. Account expiration is a separate date. Unlocking a password does not remove an expired account date. Enforcement depends on the login service consulting these account settings; none of these commands terminates existing processes.

## Service Accounts and Non-Login Shells

A service account gives an application its own identity and file ownership without requiring a human login.

```bash
sudo useradd -r -M -s /usr/sbin/nologin appuser
getent passwd appuser
id appuser
```

`-r` selects the configured system-account range. `-M` explicitly avoids creating a home; `-s` selects the non-login shell. A low UID is a distribution convention, not a new permission level. Check local configuration rather than assuming a universal UID cutoff.

`nologin` refuses a normal shell login. It does not prevent an authorized administrator or service manager from running a process with that UID. `/bin/false` is another non-interactive shell choice. Changing an ordinary user's shell alone does not turn it into a system account.

## Switching Identity: `su` and `sudo`

| Command | Behavior |
| --- | --- |
| `su deploy` | Start a shell as deploy without a full login environment |
| `su - deploy` | Start a login shell and change to deploy's home |
| `sudo -u deploy whoami` | Run one permitted command as deploy |
| `sudo whoami` | Run one permitted command as root by default |

For a normal caller, `su` generally authenticates using the target user's password. `sudo` generally authenticates the caller and checks its policy. Local authentication configuration can change this behavior.

Plain `su` retains the current directory and much of the environment; it still changes some identity-related variables. `su -` initializes a login environment. Which startup files execute depends on the shell: a Bash login shell does not automatically mean `.bashrc` is read.

Use `exit` to leave the switched shell. For a single operation, `sudo -u USER COMMAND` makes the target identity explicit.

## Restricted Sudo with `visudo`

Sudo grants the commands its policy permits. Adding someone to Ubuntu's `sudo` group commonly gives broad administrative access; it is unsuitable when only one command is required.

```bash
sudo visudo -f /etc/sudoers.d/deploy
```

Enter this rule in the editor:

```sudoers
deploy ALL=(root) NOPASSWD: /usr/bin/whoami
```

| Part | Meaning |
| --- | --- |
| `deploy` | User receiving permission |
| `ALL` | Hosts where the rule applies |
| `(root)` | Allowed target identity |
| `NOPASSWD:` | No password prompt for this command |
| `/usr/bin/whoami` | Allowed executable |

The host field `ALL` does not grant all commands. The command position controls that. A path without an argument specification permits that executable's arguments; use `""` after the path when explicitly permitting no arguments. Arguments matter for commands that can modify services or files.

```bash
sudo chown root:root /etc/sudoers.d/deploy
sudo chmod 440 /etc/sudoers.d/deploy
sudo visudo -c
sudo -l -U deploy
sudo -u deploy sudo -n /usr/bin/whoami
```

The last command should print `root`. It tests the inner sudo as **deploy**, rather than accidentally using the administrator's own permissions. `-n` fails instead of prompting when authentication is required.

Validate the whole configuration after edits. A correct file does not cancel broader access granted elsewhere. Avoid allowing shells, arbitrary editors, or user-writable scripts as supposedly restricted root commands. The exercises use the installed `whoami` command; no running systemd service is needed.

## Common Mistakes

| Mistake | Correction |
| --- | --- |
| Home path exists only in the account record | Create and inspect the actual directory and owner |
| `usermod -G` removes existing memberships | Use `-aG` when appending |
| Primary members are absent from `/etc/group`'s list | Check `id USER` and the primary GID |
| A group change seems ineffective | Check a fresh session's groups |
| Password unlock does not restore login | Inspect account expiration and the login service |
| A non-login shell is treated as a complete service-account setup | Check account type, ownership, and required access too |
| Restricted sudo is combined with membership in `sudo` | Inspect the full effective policy |
| Account deletion unexpectedly removes retained data | Decide whether to use `-r` before deletion |

## Quick Reference

```bash
getent passwd USER               # Account record
id USER                          # UID, primary and supplementary groups
sudo useradd -m -s /bin/bash USER # Create a regular account with home
sudo groupadd GROUP              # Create a group
sudo usermod -g GROUP USER        # Change primary group
sudo usermod -aG GROUP USER       # Append supplementary membership
sudo groupmod -n NEW OLD          # Rename a group
sudo passwd USER                 # Set password interactively
sudo passwd -S USER              # Inspect password state
sudo chage -l USER                # Inspect aging and account expiration
sudo userdel USER                # Remove account, retain home
sudo groupdel GROUP              # Remove unused group
sudo visudo -c                   # Check sudo configuration
sudo -l -U USER                  # Inspect effective sudo policy
```

Further reference: [useradd](https://man7.org/linux/man-pages/man8/useradd.8.html), [usermod](https://man7.org/linux/man-pages/man8/usermod.8.html), [chage](https://man7.org/linux/man-pages/man1/chage.1.html), [su](https://man7.org/linux/man-pages/man1/su.1.html), and [sudoers](https://man7.org/linux/man-pages/man5/sudoers.5.html).
