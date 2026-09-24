## Learning Objectives

After this lesson, you should be able to:

- Explain Linux distributions, terminals, and shells.
- Look up commands using `man`, `--help`, and Bash `help`.
- Recognize the main Linux directories and their purposes.
- Navigate using `pwd`, `cd`, and `ls`.
- Use absolute and relative paths and display hidden files.

---

## Linux and Distributions

**Linux** is the kernel: the part of an operating system that manages hardware, memory, and processes. A **Linux distribution** combines the kernel with system tools, libraries, and software management.

| Distribution | General characteristics |
| --- | --- |
| Ubuntu | Debian-based; commonly used on desktops and servers |
| Debian | Community-maintained; emphasizes stable releases |
| Fedora | Community distribution with frequent releases of newer software |
| Red Hat Enterprise Linux (RHEL) | Enterprise distribution with commercial support |

Linux is widely used in servers, cloud infrastructure, and containers. The navigation commands in this lesson work across these distributions. **The LearnOps lab uses Ubuntu and Bash.**

## Terminal and Shell Basics

A **terminal** provides a text interface for entering commands and viewing output. A **shell** interprets those commands. Bash and Zsh are examples of shells.

A typical terminal prompt looks like this:

```text
learner@lab:~/workspace$
```

| Part | Meaning |
| --- | --- |
| `learner` | Current username |
| `lab` | Hostname |
| `~/workspace` | Current directory, with `~` representing the user's home |
| `$` | Usually an ordinary user prompt; `#` often indicates root |

Prompts can be customized; the symbol alone does not prove your permissions. Type the command **after** the prompt, without copying `$` or `learner@lab`.

### Command structure

```bash
ls -a /etc
```

- `ls`: command to run.
- `-a`: option that includes hidden entries.
- `/etc`: target directory to list.

Options change a command's behavior. Arguments specify what it acts on. Commands do not all support the same options.

### Useful terminal shortcuts

| Shortcut | Action |
| --- | --- |
| Enter | Run the command |
| Up / Down Arrow | Browse previous commands |
| Tab | Complete a command or path; completion may require more characters |
| Ctrl+C | Interrupt a running command |
| Ctrl+L | Clear the visible terminal display |

---

## Getting Command Help

### `man` — Read the manual

```bash
man ls
```

Manual pages describe a command's purpose, syntax, and options. In the usual manual viewer:

| Key | Action |
| --- | --- |
| Arrow keys / Space | Scroll / move forward a page |
| `/almost-all`, then Enter | Search for `almost-all` in the `ls` manual |
| `n` | Move to the next match |
| `q` | Quit the viewer |

### `--help` — Show a quick reference

```bash
ls --help
/usr/bin/pwd --help
```

GNU command-line tools commonly support `--help`. In Bash, plain `pwd` is usually a built-in, so use `help pwd` for its help or `/usr/bin/pwd --help` for the external GNU command. Other programs may use different help options.

### `help` — Explain Bash built-ins

```bash
help cd
help pwd
```

`cd` is part of the shell itself. Bash's `help` documents built-ins directly.

> Minimal Linux installations may omit manual pages. The LearnOps lab includes `man`; on another system, use available command help or the tool's documentation.

## The Linux Filesystem Hierarchy

Linux has a single directory tree beginning at **`/`**, called the root directory. Files and directories are located within this tree.

```text
/
├── home/
│   └── learner/
│       └── workspace/
├── etc/
├── var/
│   └── log/
├── usr/
│   ├── bin/
│   └── lib/
├── tmp/
├── opt/
├── root/
├── dev/
├── proc/
└── sys/
```

| Directory | Purpose |
| --- | --- |
| `/home` | Home directories for ordinary users |
| `/etc` | System-wide configuration |
| `/var` | Changing data such as logs, caches, and application data |
| `/var/log` | Many system and application log files |
| `/usr` | Installed software, libraries, and shared data |
| `/usr/bin` | Many executable commands |
| `/bin` | Essential commands; often a link to `/usr/bin` on modern systems |
| `/tmp` | Temporary files; cleanup behavior depends on system configuration |
| `/opt` | Additional application software |
| `/root` | Usually the root user's home directory |
| `/dev` | Device interfaces |
| `/proc` and `/sys` | Virtual files exposing process, kernel, and device information |

**`/`, `/root`, and `~` are different.** `/` is the filesystem root; `/root` is a home directory; `~` expands to your own home directory. For the lab user, `~` means `/home/learner`.

---

## Navigating Directories

### `pwd` — Print the working directory

The working directory is your current location in the filesystem.

```bash
pwd
```

At the start of the lab, the output is:

```text
/home/learner/workspace
```

### `cd` — Change directory

```bash
cd /var/log       # Go to an absolute path
cd ..             # Move to the parent directory
cd /              # Go to the filesystem root
cd ~              # Go to your home directory
cd                # Also go to your home directory
cd -              # Return to the previous directory
```

A successful `cd` usually produces no output. `cd -` also prints the destination. Use `pwd` to confirm your location.

### Absolute and relative paths

An **absolute path** starts with `/` and is resolved from the filesystem root. A **relative path** is resolved from the current working directory.

If your current directory is `/home/learner`:

| Path | Resolves to |
| --- | --- |
| `/home/learner/workspace` | `/home/learner/workspace` |
| `workspace` | `/home/learner/workspace` |
| `./workspace` | `/home/learner/workspace` |
| `../` | `/home` |
| `/workspace` | `/workspace`, a different location |

`.` means the current directory; `..` means its parent. `~` is a shell shortcut, expanded before the command runs.

```bash
cd /home/learner
cd workspace
pwd
```

Output:

```text
/home/learner/workspace
```

**Path names are case-sensitive:** `Documents` and `documents` differ. Quote paths containing spaces, for example `cd "team notes"`, if that directory exists.

## Listing Files and Hidden Entries

### `ls` — List directory contents

```bash
ls                # List entries in the current directory
ls /etc           # List another directory without moving there
ls -l             # Show a detailed listing
ls -lh            # Show details with human-readable sizes
ls -a             # Include hidden entries, . and ..
ls -A             # Include hidden entries, excluding . and ..
ls -1             # Print one entry per line
```

Options can be combined: `ls -1A` lists visible and hidden entries, one per line, without `.` and `..`.

> `-1` is the number one. `-l` is lowercase L. They have different meanings.

### Reading a detailed listing

Example output from `ls -l`:

```text
drwxr-xr-x 2 learner learner 4096 Sep 24 10:00 Documents
-rw-r--r-- 1 learner learner   24 Sep 24 10:00 notes.txt
```

The columns show type and permissions, link count, owner, group, size, modification time, and name. A leading `d` identifies a directory; `-` identifies a regular file. Permissions and links are covered in later lessons.

### Hidden files and directories

Names beginning with a dot are omitted by a normal `ls`. Examples include `.profile` and `.config`.

```bash
ls -A ~
```

This lists your home directory including hidden entries. **Hidden does not mean protected or encrypted**; the dot only affects normal listing behavior.

---

## Common Errors

| Error or confusion | Explanation and correction |
| --- | --- |
| `No such file or directory` | Check spelling, case, and the starting directory with `pwd` |
| `Not a directory` | `cd` needs a directory, not a regular file |
| `Permission denied` | You may lack access; confirm the intended path before trying elevated privileges |
| `ls /etc` did not move you | `ls` lists; `cd` changes directory |
| `cd /` did not go home | Use `cd ~` or `cd` for your home directory |
| The manual is still open | Press `q` to return to the shell |

## Quick Reference

```bash
pwd                   # Current location
cd /path              # Navigate using an absolute path
cd directory          # Navigate using a relative path
cd ..                 # Parent directory
cd ~                  # Home directory
cd -                  # Previous directory
ls -lh                # Detailed listing with readable sizes
ls -1A                # One entry per line, including hidden names
man ls                # Full manual
ls --help             # Quick help for ls
help cd               # Bash built-in help
```

## Lab: Filesystem Navigation

Start the lab from the **Lab** tab. Your working directory is `/home/learner/workspace`. The prepared practice files are under `/opt/linux-practice`; they represent configuration, home, and log directories. No `sudo` is required.

```text
/opt/linux-practice/
├── etc/demo.conf
├── home/demo/
│   ├── .config/
│   ├── .profile
│   ├── Documents/
│   └── welcome.txt
└── var/log/demo.log
```

### Saving results for validation

Navigation commands do not create a record that the grader can check. Use **`>` to save command output** to the specified answer file. This creates or replaces that file, and the output will not appear in the terminal.

```bash
pwd > ~/workspace/practice-location.txt
ls -1 /etc > ~/workspace/practice-list.txt
```

These two filenames are examples, not graded answers. Keep `~/workspace/` in your answer paths so the destination stays correct after changing directory. Output redirection is covered further in the reading and editing lesson.

### Tasks

1. Navigate to /opt/linux-practice/etc and save pwd output to ~/workspace/config-location.txt
2. From /opt/linux-practice/etc, move up one directory and save pwd output to ~/workspace/parent-location.txt
3. List the visible entries in /opt/linux-practice/home/demo, one per line, and save them to ~/workspace/visible-list.txt
4. List all entries in /opt/linux-practice/home/demo including hidden entries but excluding . and .., one per line, and save them to ~/workspace/all-list.txt
5. Return to your home directory and save pwd output to ~/workspace/home-location.txt

Select **Check Solution** after saving your answers. Each task begins incomplete. Validation compares saved results, not command history; listing order does not matter. Empty, missing, or incorrect answers fail. Keep the prepared files unchanged and overwrite an incorrect answer with the corrected output before checking again.

The **Quiz** reviews the lesson concepts. **Scenarios** contains review questions, a worked path-troubleshooting example, and an independent navigation exercise.
