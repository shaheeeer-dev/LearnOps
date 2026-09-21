## Learning Objectives

After this lesson, you will be able to:
- [ ] Explain the Linux filesystem hierarchy and locate key directories
- [ ] Navigate the filesystem using `pwd`, `cd`, and `ls`
- [ ] Create, copy, move, and delete files and directories
- [ ] Find files using `find` and `locate`
- [ ] View file contents using `cat`, `head`, `tail`, and `less`
- [ ] Search for text inside files using `grep`

---

## Why Linux?

Every server you'll ever work with in DevOps runs Linux. AWS EC2 instances, DigitalOcean droplets, Docker containers — they all start with Linux.

When your app crashes at 2am, you need to:
- SSH into the server
- Navigate to the log directory
- Find the error
- Fix it fast

That requires knowing Linux basics fluently.

---

## The Linux Filesystem Hierarchy

Unlike Windows (C:\ drive, D:\ drive), Linux has a **single tree** starting at `/` (root).

```text
/ (root — everything lives here)
├── /home        ← User home directories (/home/shaheer)
├── /etc         ← System configuration files
├── /var         ← Variable data: logs, databases, mail
│   └── /var/log ← Log files (check here when things break)
├── /usr         ← User programs and libraries
│   ├── /usr/bin ← Executable programs (ls, cat, grep...)
│   └── /usr/lib ← Libraries
├── /bin         ← Essential system commands
├── /tmp         ← Temporary files (cleared on reboot)
├── /opt         ← Optional/third-party software
├── /dev         ← Device files (hard drives, terminals)
├── /proc        ← Virtual: running processes info
└── /sys         ← Virtual: kernel and hardware info
```

### Key Directories DevOps Engineers Use Daily

| Directory | Purpose | When you use it |
|-----------|---------|-----------------|
| `/etc` | Config files | Editing nginx.conf, sshd_config |
| `/var/log` | Log files | Debugging errors |
| `/home/username` | Your files | Working directory |
| `/tmp` | Temp storage | Scratch space, safe to delete |
| `/opt` | Third-party apps | Installing Jenkins, custom tools |
| `/proc` | Process info | Checking CPU, memory, running processes |

---

## Navigating the Filesystem

### pwd — Print Working Directory

```bash
pwd
# Output: /home/shaheer
```

Always know where you are. Get in the habit of typing `pwd` when lost.

### cd — Change Directory

```bash
cd /var/log         # Go to /var/log (absolute path)
cd ~                # Go to your home directory
cd ..               # Go up one directory
cd ../..            # Go up two directories
cd -                # Go back to previous directory
cd logs             # Go into 'logs' subdirectory (relative path)
```

**Absolute vs Relative:**
- `/var/log` — absolute (starts with `/`, always the same regardless of where you are)
- `logs/nginx` — relative (relative to your current position)

### ls — List Directory Contents

```bash
ls                  # Basic list
ls -l               # Long format (permissions, owner, size, date)
ls -la              # Include hidden files (starting with .)
ls -lh              # Human-readable file sizes (KB, MB, GB)
ls -lR              # Recursive (all subdirectories)
ls -lt              # Sort by modification time (newest first)
ls /var/log         # List a specific directory
```

**Reading `ls -la` output:**

```text
drwxr-xr-x  2 shaheer developers 4096 Jul 16 10:00 workspace/
-rw-r--r--  1 shaheer developers 1234 Jul 16 09:30 notes.txt
^           ^ ^       ^          ^    ^             ^
type+perms  links owner group    size date          name
```

- `d` at start = directory, `-` = regular file
- Permissions (10 chars): see Lesson 2 for full explanation

---

## Creating Files and Directories

### touch — Create Empty File

```bash
touch notes.txt              # Create empty file
touch file1.txt file2.txt    # Create multiple files
touch /tmp/testfile          # Create file at specific path
```

Also updates the last-modified timestamp on existing files.

### mkdir — Make Directory

```bash
mkdir projects               # Create single directory
mkdir -p projects/web/src    # Create nested directories (-p = parents)
mkdir dir1 dir2 dir3         # Create multiple directories
```

**Always use `-p`** when creating nested paths — avoids errors if intermediate dirs don't exist.

---

## Copying, Moving, and Deleting

### cp — Copy Files

```bash
cp file.txt backup.txt               # Copy file
cp file.txt /tmp/backup.txt          # Copy to different location
cp -r myproject/ /backup/myproject/  # Copy directory (-r = recursive)
cp -p file.txt backup.txt            # Preserve permissions and timestamps
```

### mv — Move/Rename Files

```bash
mv old-name.txt new-name.txt         # Rename file
mv file.txt /var/backups/            # Move file to directory
mv mydir/ /opt/mydir/                # Move directory
```

`mv` also works as rename — just move to same directory with new name.

### rm — Remove Files

```bash
rm file.txt                          # Delete file (no trash can!)
rm -i file.txt                       # Ask for confirmation first (safer)
rm -r myproject/                     # Remove directory and contents
rm -rf myproject/                    # Force remove (no prompts) — DANGEROUS
```

> ⚠️ **`rm -rf` has no undo.** Never run `rm -rf /` or `rm -rf *` in the wrong directory. This has destroyed production servers.

---

## Finding Files

### find — Search the Filesystem

```bash
find /var/log -name "*.log"         # Find all .log files in /var/log
find /home -name "notes.txt"        # Find by exact name
find /tmp -type f                   # Find only files (not directories)
find /tmp -type d                   # Find only directories
find /var/log -mtime -7             # Modified in last 7 days
find /var/log -size +100M           # Files larger than 100MB
find / -name "nginx.conf" 2>/dev/null  # Suppress permission errors
```

### locate — Fast File Search

```bash
locate nginx.conf                    # Find by name (uses database index)
locate -i report.txt                 # Case-insensitive search
sudo updatedb                        # Update the locate database
```

`locate` is faster than `find` but only searches the index (updated nightly). Use `find` when you need real-time accuracy.

---

## Viewing File Contents

### cat — Show Entire File

```bash
cat /etc/hosts                       # Show file contents
cat -n file.txt                      # Show with line numbers
cat file1.txt file2.txt              # Show multiple files concatenated
```

Best for short files. For long files, use `less`.

### less — Paged Viewing

```bash
less /var/log/syslog                 # Navigate with arrow keys
# Controls: q (quit), / (search), n (next match), g (top), G (bottom)
```

### head and tail

```bash
head file.txt                        # First 10 lines (default)
head -n 20 file.txt                  # First 20 lines
tail file.txt                        # Last 10 lines
tail -n 50 file.txt                  # Last 50 lines
tail -f /var/log/syslog              # Follow live (essential for debugging!)
```

`tail -f` is one of the most-used DevOps commands. It streams new lines as they're written — perfect for watching logs in real time.

### grep — Search File Contents

```bash
grep "error" /var/log/syslog                  # Find lines with "error"
grep -i "error" /var/log/syslog               # Case-insensitive
grep -r "FAILED" /var/log/                    # Recursive (search all files)
grep -n "error" file.txt                      # Show line numbers
grep -v "debug" /var/log/syslog               # Invert: show lines WITHOUT "debug"
grep -c "error" /var/log/syslog               # Count matching lines
cat /var/log/syslog | grep "error" | tail -20 # Chain commands with pipes
```

---

## Putting It Together (Real DevOps Scenario)

**Situation:** You SSH into a server. The app is down. Find out why.

```bash
# 1. Where am I?
pwd

# 2. Where are the logs?
ls /var/log/

# 3. Check the app log (last 100 lines)
tail -n 100 /var/log/myapp/app.log

# 4. Find all errors in the last 50 lines
tail -n 50 /var/log/myapp/app.log | grep -i "error"

# 5. Watch live as the app tries to restart
tail -f /var/log/myapp/app.log

# 6. Find config file
find /etc -name "myapp.conf" 2>/dev/null

# 7. Check the config
cat /etc/myapp/myapp.conf
```

That's a real debugging session in under 10 commands.

---

## Common Mistakes

1. **Using `rm` without `-i` for important files** — always confirm before deleting
2. **Forgetting `-r` with `cp` or `rm` for directories** — these flags are required
3. **Using `cat` for huge files** — use `less` or `tail` instead
4. **Absolute vs relative path confusion** — when in doubt, use absolute paths
5. **Not using `find ... 2>/dev/null`** — permission errors flood the output; suppress them

---

## Quick Reference Card

```bash
pwd                    # Where am I?
ls -la                 # What's here?
cd /path               # Go to path
cd ..                  # Go up one level
touch file.txt         # Create empty file
mkdir -p a/b/c         # Create nested dirs
cp -r src/ dst/        # Copy directory
mv old.txt new.txt     # Rename/move
rm -ri mydir/          # Delete safely
find /path -name "*.log"  # Find files
tail -f /var/log/syslog   # Watch live logs
grep -i "error" file.txt  # Search in file
```


## Saving Command Output

Read-only commands do not leave evidence in the filesystem. In this lab, save their
output to the named answer files so Check Solution can check your results.
`>` creates or replaces a file; `>>` appends. Use `>` for these exercises to avoid duplicates.

```bash
echo "Practice note" > ~/workspace/example.txt
cat ~/workspace/example.txt
ls -1 /etc > ~/workspace/etc-list.txt  # One entry per line
find /tmp -type f -name "*.txt" > ~/workspace/text-files.txt
grep -i "warning" application.log > warnings.txt
```

The grader checks saved results, not your command history. Keep source log files unchanged.
For the copy exercise, use `echo "Linux practice" > ...` to write a single line before copying it.

## Interactive Lab

The terminal starts in `/home/learner/workspace`. Use the exact file paths below.

1. Navigate to /var/log/demo and save pwd output to ~/workspace/location.txt and ls -1 output to ~/workspace/log-list.txt
2. Create both ~/workspace/project/src and ~/workspace/project/docs directories
3. Write Linux practice to ~/workspace/project/src/notes.txt and copy it to ~/workspace/project/docs/notes.txt
4. Find all regular .log files under /var/log/demo and save their absolute paths to ~/workspace/log-files.txt
5. Save all lines matching error, case-insensitively, from ~/workspace/practice/errors.log to ~/workspace/error-lines.txt

Run **Check Solution** after making changes. Every task starts incomplete.
