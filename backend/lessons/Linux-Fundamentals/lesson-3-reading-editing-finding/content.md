## Learning Objectives

After this lesson, you should be able to:

- Read an entire text file or select its first or last lines.
- Browse long files and make simple edits in Nano and Vim.
- Find files by name and search for text inside them.
- Compare file versions and save command results safely.

## Reading Text Files

Choose a command based on how much of the file you need. These commands display text; they do not edit the source file.

| Command | Best use |
| --- | --- |
| `cat` | Display a short file in full |
| `less` | Browse a long file a screen at a time |
| `head` | Read the beginning of a file |
| `tail` | Read the end, or follow new lines |

### `cat` — Display the whole file

```bash
cat app.conf
cat -n app.conf
cat header.txt footer.txt
```

`-n` adds line numbers to the displayed output. Multiple filenames are read in the order supplied. `cat` does not pause for long files, so use `less` when the output is too large for one screen.

### `less` — Browse without editing

```bash
less app.log
```

| Key | Action |
| --- | --- |
| Up / Down Arrow | Move one line |
| Space / `b` | Forward / back one screen |
| `g` / `G` | Beginning / end of the file |
| `/error`, then Enter | Search forward for `error` |
| `n` / `N` | Next / previous search match |
| `q` | Quit and return to the shell |

Searching in `less` normally distinguishes uppercase and lowercase. Browsing does not modify the file.

### `head` and `tail` — Select lines

```bash
head -n 3 app.log
tail -n 2 app.log
```

Without `-n`, each displays 10 lines. If the file is shorter, all available lines are shown.

Given this file:

```text
INFO Starting
INFO Loading configuration
ERROR Connection failed
INFO Retrying
INFO Ready
```

`head -n 3` displays the first three lines; `tail -n 2` displays `INFO Retrying` and `INFO Ready`.

```bash
tail -f app.log
```

`-f` follows new data written to the file. It keeps running until interrupted with **Ctrl+C**. Use ordinary `tail` when you need a command that finishes and produces a fixed result.

---

## Editing with Nano

Nano displays its shortcuts along the bottom of the screen. `^` means Ctrl: `^O` means **Ctrl+O**, not typing the two characters.

```bash
nano app.conf
```

1. Move with the arrow keys and type or delete text normally.
2. Press **Ctrl+O** to write the file.
3. Press **Enter** to confirm the filename.
4. Press **Ctrl+X** to exit.

| Shortcut | Action |
| --- | --- |
| Ctrl+W | Search for text |
| Ctrl+K | Cut the current line |
| Ctrl+U | Paste the cut text |
| Ctrl+O | Save (Write Out) |
| Ctrl+X | Exit |

If you exit with unsaved changes, Nano asks whether to save. Opening a nonexistent filename does not create a saved file until you write it.

## Editing with Vim

Vim uses modes. In **Normal mode**, keys are commands. In **Insert mode**, keys enter text. Pressing **Esc** returns to Normal mode.

```bash
vim app.conf
```

| Action | Keys |
| --- | --- |
| Start entering text | `i` from Normal mode |
| Stop entering text | Esc |
| Save | `:w`, then Enter |
| Save and exit | `:wq`, then Enter |
| Exit if there are no unsaved changes | `:q`, then Enter |
| Discard unsaved changes and exit | `:q!`, then Enter |
| Search forward | `/debug`, then Enter, in Normal mode |
| Repeat search | `n` in Normal mode |
| Undo | `u` in Normal mode |
| Delete the current line | `dd` in Normal mode |

A simple editing sequence is **open → `i` → edit → Esc → `:wq` → Enter**. If typing produces unexpected actions, check which mode you are in. After saving with either editor, use `cat` to verify the file.

> `:q!` discards unsaved edits. Use it only when you intend to abandon those changes.

---

## Finding Files by Name

### `find` — Search the current filesystem

`find` starts at the supplied directory and searches inside it, including nested directories.

```bash
find /etc -name 'hosts'
find ~/workspace -type f -name '*.conf'
find ~/workspace -type d -name 'archive'
find ~/workspace -type f -iname '*.TXT'
```

| Expression | Meaning |
| --- | --- |
| `-name 'pattern'` | Match names with case sensitivity |
| `-iname 'pattern'` | Match names without case sensitivity |
| `-type f` | Regular files only |
| `-type d` | Directories only |

Quote patterns such as `'*.conf'` so the shell does not expand them before `find` receives them. A directory can also have a name ending in `.conf`; `-type f` excludes it.

An absolute starting path produces absolute result paths. Starting with `.` produces paths relative to that starting point. No output usually means no matches; read any errors before assuming the search was complete.

### `locate` — Search an index

```bash
locate service.conf
```

`locate` searches a stored filename database, so it is often faster than walking a directory tree. It does **not** search file contents. Results may include paths containing the search text rather than only an exact filename match.

The index is created by `updatedb`, often through a system schedule. A newly created file may be missing from results until the index is refreshed; a deleted file may still be listed. Use `find` to search the current filesystem.

A prepared index can be selected explicitly:

```bash
locate -d /lesson/reading.db service.conf
```

This is the index supplied for this lesson's standard lab. It includes only the prepared reference tree. You do not need administrator access or to run `updatedb` yourself.

## Searching File Contents with `grep`

`grep` prints lines matching a pattern. It searches **inside files**, whereas `find` and `locate` search paths.

```bash
grep 'error' app.log
grep -i 'error' app.log
grep -n 'port' app.conf
grep -F 'server.example.com' app.conf
```

| Option | Purpose |
| --- | --- |
| `-i` | Ignore letter case |
| `-n` | Prefix matches with their line numbers |
| `-v` | Print lines that do not match |
| `-c` | Count matching lines |
| `-F` | Match literal text rather than a regular expression |

`grep -i 'error'` matches `error`, `ERROR`, and `Error`. It prints the whole matching line, preserving source order. Add `-n` only when line numbers are requested.

Basic `grep` patterns can have special meanings; for example, `.` normally matches any single character. Use `-F` when you want literal text. Detailed pattern matching belongs in later scripting lessons.

---

## Comparing Files with `diff`

```bash
diff old.conf new.conf
diff -u old.conf new.conf
```

No output means the text matches. Unified format (`-u`) groups nearby changes with context:

```text
--- old.conf
+++ new.conf
@@ -1,2 +1,2 @@
-mode=development
+mode=production
 port=8080
```

The example omits the timestamps that usually appear on the first two lines. `---` names the old file and `+++` the new one. Within a change block, `-` marks a removed line, `+` an added line, and a space unchanged context. `@@` describes the compared line ranges.

| Exit status | Meaning |
| --- | --- |
| `0` | Files match |
| `1` | Differences found; a normal comparison result |
| `2` | Trouble comparing, such as an unreadable file |

`diff` reports changes; it does not apply them to either file. File order matters: reversing old and new reverses the changes.

## Saving Command Output

**Standard output** is a command's normal result. The shell can send it to a file instead of displaying it.

| Operator | Effect |
| --- | --- |
| `>` | Create a file, or replace its existing contents |
| `>>` | Create a file, or append to its existing contents |

```bash
head -n 3 app.log > first-lines.txt
grep -i 'error' app.log > errors.txt
find /etc -type f -name '*.conf' > config-files.txt
cat header.txt > report.txt
cat footer.txt >> report.txt
diff -u old.conf new.conf > config.diff
```

The report example writes the header first and then appends the footer. Repeating the append adds the footer again. Repeating the first command resets the report to just the header.

Error messages are a separate stream and are not saved by ordinary `>`. An empty result can create an empty output file; that does not prove the command found the requested information.

> Never use the same file as both input and the `>` destination, such as `cat app.conf > app.conf`. The shell truncates the destination before the command reads it. Save to a different path.

## Common Mistakes

| Problem | Correction |
| --- | --- |
| Too much output from `cat` | Browse with `less` or select lines with `head`/`tail` |
| Vim commands appear as text | Press Esc before `:wq` |
| A new file is missing from `locate` | Use `find`; the index may be older than the file |
| A `.conf` directory appears in results | Add `-type f` to `find` |
| Uppercase errors are missed | Use `grep -i` |
| Saved results contain unwanted prefixes | Avoid `grep -n` unless requested |
| A report loses its header | Use `>>` when appending |
| `diff` exits with status 1 | Differences were found; inspect the output |

## Quick Reference

```bash
cat -n file.txt                  # Display with line numbers
less file.txt                    # Browse; q exits
head -n 3 file.txt               # First three lines
tail -n 2 file.txt               # Last two lines
nano file.txt                    # Edit; Ctrl+O saves, Ctrl+X exits
vim file.txt                     # i edits; Esc then :wq saves/exits
find /path -type f -name '*.txt' # Search current files
locate filename                 # Search indexed paths
grep -i 'error' app.log          # Case-insensitive matching lines
diff -u old.txt new.txt          # Compare two versions
cat first.txt > report.txt       # Replace output file
cat second.txt >> report.txt     # Append to output file
```
