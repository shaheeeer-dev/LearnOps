## Learning Objectives

After this lesson, you should be able to:

- Create, copy, move, rename, and remove files and directories.
- Identify common file types and inspect timestamps.
- Explain filenames, inodes, and link counts.
- Create hard links and symbolic links and recognize a broken link.

## Files and Directories

A **file** stores data. A **directory** associates names with filesystem objects, including files and other directories. Linux determines an object's type from filesystem metadata, not just its filename extension.

Commands below use example names. Relative paths refer to your current directory; use `pwd` and `ls` to check your location before changing files.

### `touch` — Create an empty file

```bash
touch notes.txt
touch first.txt second.txt
```

If a file does not exist, `touch` creates an empty regular file. If it already exists, `touch` updates its access and modification timestamps without erasing its contents.

### `mkdir` — Create directories

```bash
mkdir project
mkdir -p project/src project/docs
```

`mkdir -p` creates missing parent directories and accepts directories that already exist. Without `-p`, the parent directory must exist.

---

## Copying Files and Directories

### `cp` — Make an independent copy

```bash
cp notes.txt notes-backup.txt
cp notes.txt project/docs/
cp -r project project-backup
```

The first command copies a file to a new filename. The second puts it in an existing directory. `-r` copies a directory and its contents recursively.

When `project-backup` does not exist, the last command creates it as a copy of `project`. If it already exists as a directory, the copy is placed inside it as `project-backup/project`.

| Option | Purpose |
| --- | --- |
| `-r` | Copy a directory recursively |
| `-i` | Ask before overwriting an existing destination |
| `-p` | Preserve mode, ownership where permitted, and timestamps |

```bash
cp -i notes.txt notes-backup.txt
cp -p notes.txt dated-backup.txt
```

A normal copy has its own inode and independent contents. Changing the copy does not change the original. An existing destination can be overwritten; check the destination path first.

## Moving and Renaming

### `mv` — Change a file's location or name

```bash
mv notes.txt meeting-notes.txt
mv meeting-notes.txt project/docs/
mv project/docs/meeting-notes.txt project/docs/release-notes.txt
```

Renaming is a move within the same directory. Moving a file removes its old name or location; copying keeps the original.

`mv -i source destination` asks before replacing an existing destination. Moving within one filesystem normally retains the inode. Moving across filesystems involves copying and removing the original, so the inode may change.

## Removing Files and Directories

```bash
rm -i notes-backup.txt
rmdir empty-directory
rm -ri project-backup
```

| Command | Use |
| --- | --- |
| `rm file` | Remove a file name |
| `rm -i file` | Ask for confirmation before removal |
| `rmdir directory` | Remove an empty directory; fail if it contains entries |
| `rm -r directory` | Remove a directory and its contents |

> `rm` does not normally move files to a desktop trash folder. Check `pwd` and the exact target before deleting. Avoid force flags and broad wildcards while learning.

`rm` on a symbolic link removes the link itself, not its target. Use the link's name without a trailing slash.

---

## File Types

The first character of `ls -l` output identifies the object type.

| Character | Type | Example use |
| --- | --- | --- |
| `-` | Regular file | Text, images, executable programs |
| `d` | Directory | Groups file and directory names |
| `l` | Symbolic link | Refers to another path |
| `b` | Block device | Disk interface |
| `c` | Character device | Terminal or other byte-stream interface |
| `p` | Named pipe (FIFO) | Communication between processes |
| `s` | Socket | Communication endpoint |

For directories, use `ls -ld directory` to inspect the directory itself rather than list its contents.

```bash
ls -l
ls -ld project
file project/docs/release-notes.txt
```

`file` examines a file to describe its content or type. A `.txt` extension is a naming convention, not a guarantee that the file contains text. Device files, pipes, and sockets only need to be recognized at this stage.

## Timestamps

Use `stat` to inspect a file's metadata:

```bash
stat project/docs/release-notes.txt
```

| Timestamp | Meaning |
| --- | --- |
| Access (`atime`) | Records reads, subject to filesystem and mount policies |
| Modify (`mtime`) | Last change to file contents |
| Change (`ctime`) | Last inode metadata change, including changes caused by writing contents |
| Birth | Creation time, if the filesystem and tools expose it |

**`ctime` is not creation time.** An ordinary `ls -l` listing displays modification time. A read may not immediately update access time because systems commonly reduce timestamp writes.

```bash
touch existing.txt
touch -m existing.txt
touch -r reference.txt existing.txt
```

`touch` updates access and modification time; `-m` updates modification time only. `-r` copies access and modification times from a reference file. These operations also affect `ctime`; `touch` does not let you set `ctime` directly.

## Inodes and Filenames

An **inode** holds metadata such as file type, ownership, timestamps, link count, and information used to locate file data. The filename is stored in its parent directory, not in the inode itself.

```bash
ls -li project/docs/release-notes.txt
stat project/docs/release-notes.txt
```

`ls -i` displays the inode number. Inode numbers are unique **within a filesystem**, not across the entire computer. Use both the device and inode when comparing files on different filesystems.

```text
Directory entry                  Filesystem object
plan.txt ──────────────────────> inode 4102 ──> file data
```

Deleting a filename removes a directory entry. File storage is released after no hard links remain and no process still has the file open.

---

## Hard Links

A **hard link** adds another name for the same inode and file data.

```bash
ln plan.txt plan-hard.txt
ls -li plan.txt plan-hard.txt
```

Example output (your inode numbers and dates will differ):

```text
4102 -rw-r--r-- 2 learner learner 32 Sep 24 10:00 plan-hard.txt
4102 -rw-r--r-- 2 learner learner 32 Sep 24 10:00 plan.txt
```

Both names have inode `4102`; the link count is `2`. Neither name is a separate copy. Changing contents through either name changes the same file.

```text
plan.txt ────────┐
                ├──> inode 4102 ──> shared file data
plan-hard.txt ──┘
```

Removing `plan.txt` leaves `plan-hard.txt` usable. Hard links must stay on the same filesystem, and ordinary users cannot create hard links to directories.

## Symbolic (Soft) Links

A **symbolic link**, or symlink, is a separate filesystem object containing a target path.

```bash
ln -s plan.txt plan-soft.txt
ls -l plan-soft.txt
readlink plan-soft.txt
```

`ls -l` shows `plan-soft.txt -> plan.txt`. `readlink` prints the stored target path. Symbolic links can point to directories and cross filesystem boundaries.

```text
plan-soft.txt ──> its own inode ──> path "plan.txt" ──> target file
```

A relative target is resolved from the **directory containing the link**, not the terminal's current directory. For example, `ln -s plan.txt project/docs/plan-soft.txt` refers to `project/docs/plan.txt`.

If the target is moved or removed, the link can become **dangling** (broken). The link still exists, but its stored path no longer leads to the target. Remove the broken link and create it again with the correct target path.

### Copy vs hard link vs symbolic link

| Property | Copy (`cp`) | Hard link (`ln`) | Symbolic link (`ln -s`) |
| --- | --- | --- | --- |
| Separate inode | Yes | No | Yes, for the link |
| Independent file contents | Yes | No | No; accessing it follows the target |
| Can cross filesystems | Yes | No | Yes |
| Can refer to a directory | Copy with `-r` | Normally no | Yes |
| Usable after original name is deleted | Yes | Yes | No, if that was its target path |

## Common Mistakes

| Mistake | Correction |
| --- | --- |
| Copying a directory without `-r` | Use `cp -r` and check whether the destination already exists |
| Using `rmdir` on a non-empty directory | Inspect the contents before choosing recursive removal |
| Calling `ctime` creation time | It records metadata changes; Birth may show creation time |
| Treating a hard link as a backup | It shares the same contents; use a copy for independence |
| Giving a symlink the wrong relative target | Resolve the target from the link's directory |

## Quick Reference

```bash
touch file.txt                    # Empty file or timestamp update
mkdir -p project/src              # Create nested directories
cp -i source.txt backup.txt        # Copy with overwrite confirmation
cp -r source-dir backup-dir        # Copy a directory
mv -i old.txt new.txt              # Move or rename
rm -i unwanted.txt                # Remove a file with confirmation
rmdir empty-dir                   # Remove an empty directory
file file.txt                     # Describe file type/content
stat file.txt                     # Inspect metadata and timestamps
ls -li file.txt                   # Show inode and detailed listing
touch -r reference.txt file.txt    # Match reference access/modify times
ln file.txt hard-link.txt          # Add a name for the same inode
ln -s file.txt soft-link.txt       # Create a symbolic link
readlink soft-link.txt             # Show its stored target path
```
