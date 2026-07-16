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
# deploy ALL=(ALL) NOPASSWD: /bin/systemctl restart nginx
```

---

## Switching Users

```bash
su deploy          # Switch user (keeps environment)
su - deploy        # Switch user (login shell, loads .profile)
sudo -u deploy whoami
```

---

## Interactive Lab

Complete these tasks in your lab terminal:

1. Create user `deploy` with home directory
2. Ensure group `webteam` exists and add `deploy` to it
3. Create system user `appuser` with no login shell
4. Lock `deploy` then unlock the account
5. Grant `deploy` sudo access (add to sudo group or sudoers.d)

Run **Check Solution** when done.
