# Users & Groups

## Learning Objectives

After this lesson, you will be able to:
- [ ] Explain how Linux manages users and groups
- [ ] Read and interpret `/etc/passwd` and `/etc/group`
- [ ] Create users with `useradd` and manage groups
- [ ] Modify users with `usermod`
- [ ] Configure and use `sudo` safely
- [ ] Switch users with `su` and `su -`

---

## Why Users & Groups Matter

Linux is a **multi-user** operating system. Every process runs as a specific user. Every file is owned by a user and group.

In DevOps you constantly:
- Create service accounts for applications
- Add deploy users to the right groups
- Configure sudo for safe privilege escalation
- Lock accounts when people leave

---

## Key Files

| File | Purpose |
|------|---------|
| `/etc/passwd` | User accounts (username, UID, home, shell) |
| `/etc/shadow` | Encrypted passwords (root only) |
| `/etc/group` | Groups and their members |
| `/etc/sudoers` | Who can run commands as root |

View users:
```bash
cat /etc/passwd
getent passwd deploy
```

View groups:
```bash
cat /etc/group
getent group webteam
```

---

## User Management Commands

### Create a user
```bash
sudo useradd -m -s /bin/bash deploy    # -m creates home directory
sudo passwd deploy                      # Set password
```

### Create a system user (no login)
```bash
sudo useradd -r -s /usr/sbin/nologin appuser
```

### Modify a user
```bash
sudo usermod -aG webteam deploy        # Add to group (-aG append)
sudo usermod -s /bin/bash deploy       # Change shell
sudo usermod -L deploy                 # Lock account
sudo usermod -U deploy                 # Unlock account
```

### Delete a user
```bash
sudo userdel -r deploy                 # -r removes home directory
```

---

## Group Management

```bash
sudo groupadd webteam
sudo groupadd -g 1500 customgroup      # Specific GID
sudo groupdel webteam
```

---

## sudo — Safe Privilege Escalation

Instead of logging in as root, grant specific sudo access:

```bash
sudo usermod -aG sudo deploy           # Full sudo (Ubuntu)
```

For command-specific access, create a file in `/etc/sudoers.d/`:
```bash
sudo visudo -f /etc/sudoers.d/deploy
# deploy ALL=(root) NOPASSWD: /usr/bin/whoami
```

---

## Switching Users

```bash
su deploy          # Switch user (keeps environment)
su - deploy        # Switch user (login shell, loads .profile)
sudo -u deploy whoami
```

---

## Lab-specific sudo Access

The lab has no running systemd or nginx service. Use the installed `/usr/bin/whoami`
command to practice a restricted sudo rule instead:

```bash
sudo visudo -f /etc/sudoers.d/deploy
# Add this one line in the editor:
# deploy ALL=(root) NOPASSWD: /usr/bin/whoami
sudo chmod 440 /etc/sudoers.d/deploy
sudo chown root:root /etc/sudoers.d/deploy
sudo visudo -c
sudo -l -U deploy
```

Do not also add deploy to the sudo group: that grants unrestricted commands.
The `root` run-as target and the exact command path limit what deploy may execute.

## Locking and Unlocking Passwords

`usermod -L` locks a password; `usermod -U` unlocks it. `passwd -S USER` shows
`L` for locked or `P` for a usable password. These operations concern password
login; they do not disable SSH keys or terminate existing sessions.

The lab seeds two accounts with training passwords: contractor is unlocked and
returning is locked. Lock contractor and unlock returning. This leaves two
observable results, unlike locking and immediately unlocking the same account.

```bash
sudo usermod -L contractor
sudo usermod -U returning
sudo passwd -S contractor
sudo passwd -S returning
```

A system account is created with `useradd -r`. A non-login shell alone does not
make a normal user a system account; this exercise checks both its UID range and shell.


## Interactive Lab

The terminal starts in `/home/learner/workspace` as `learner`. Run administrative commands with `sudo`.
The lab password is shown beside the lab objectives. Enter it when sudo prompts;
password characters are not displayed as you type. Sudo may remember authentication
briefly, so subsequent commands might not prompt again.

1. Create deploy with /home/deploy owned by deploy and /bin/bash as its login shell
2. Create webteam and add deploy as a member
3. Allow deploy to run only /usr/bin/whoami as root without a password using /etc/sudoers.d/deploy
4. Create appuser as a system user with a non-login shell
5. Lock the contractor password and unlock the returning password

Run **Check Solution** after making changes. Every task starts incomplete.
