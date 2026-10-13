## Learning Objectives

- Discover files with explicit type, name, depth, and symlink rules.
- Preserve filename boundaries with NUL-separated output and safe command arguments.
- Search literal strings and regular expressions while distinguishing no matches from errors.
- Select fields, inspect ranges, and count text with appropriate record definitions.
- Sort, deduplicate, and summarize records with predictable ordering.
- Compare sets of lines using compatible sorted inputs.

## From Streams to Useful Reports

Lesson 8 connected commands and preserved their statuses. Now choose the commands that locate inputs and transform their records. Before writing a pipeline, specify what one item means: a filename, a newline-delimited record, a tab-separated field, or a unique value. A command can run successfully while using the wrong definition of an item.

The lab uses Bash and GNU tools in Linux. Some flags differ on other operating systems. The graded text inputs are ASCII without NUL bytes, and ordering uses `LC_ALL=C`. Filenames are a different interface: they may contain spaces, tabs, and newlines, so use NUL boundaries for pathname streams.

## Finding Files with Explicit Rules

```bash
find /opt/text-practice/tree -type f -name '*.log'
```

The starting path sets the search scope. `-type f` selects regular files; `-name` compares the basename against a shell-style pattern. Quote `*.log` so Bash does not expand it before `find` sees it. This includes hidden matching names and is case-sensitive. `-iname` provides case-insensitive name matching, while `-path` matches the path rather than only the basename.

Common predicates and traversal controls:

| Expression | Meaning |
| --- | --- |
| `-type d` | Directories |
| `-type l` | Symbolic links under the default no-follow policy |
| `-maxdepth 1` | Starting point and its immediate children only |
| `-mindepth 1` | Exclude the starting point from selected results |
| `-empty` | Empty regular files or directories |
| `-size +10M` | Size exceeds ten rounded-up MiB units |
| `-mtime +7` | More than seven whole 24-hour age units; effectively at least eight |
| `-mmin -60` | Modified less than sixty minutes ago |
| `-newer reference.txt` | Modification time newer than the reference file |
| `-user learner` | Owned by the named user |
| `-perm -002` | Other-write permission bit is set |

Size suffixes and time rounding matter at boundaries. A size test is not the same as counting bytes with arbitrary precision, and an age in days is not a calendar-day comparison. Choose units deliberately and consult `man find` for exact boundary semantics.

Adjacent predicates imply AND. OR has lower precedence, so group alternatives:

```bash
find /opt/text-practice/tree -type f \( -name '*.log' -o -name '*.txt' \) -print
```

Without grouping, `-type f` can apply to only one branch of an OR expression. Escaping the parentheses prevents Bash from interpreting them as shell syntax.

To omit a subtree, prune it explicitly:

```bash
find ./project -type d -name .git -prune -o -type f -print
```

The pruned branch is not descended into. Keep the explicit print action on the branch you want. Preview selection carefully before replacing output with a modifying action. This lesson's exercises are read-only.

## Symlinks and Search Scope

`find -P` is the default: inspect symlinks without following them. `-L` follows links, potentially entering directories outside the apparent tree; `-H` follows a link supplied as a starting point. Put these traversal options before starting paths.

A directory named `archive.log` is not a regular log file. A symlink named `current.log` is not selected by `-P -type f`, even when its target is a regular file. Your inventory contract must specify which objects count. Avoid silently switching to `-L` to make one result appear.

Traversal can report permission errors after producing partial output. A nonempty result does not prove the search was complete. Preserve and inspect the search status when building production reports.

## Safe Filename Transport

Do not iterate over `$(find ...)` or parse `ls` output. Word splitting changes spaces into boundaries, wildcard expansion can change values, and a newline inside a filename looks like two records.

```bash
find /opt/text-practice/tree -type f -print0 | sort -z
```

Each path ends with a NUL byte, and `sort -z` keeps those boundaries. Unix filenames cannot contain NUL. Do not store this stream in a Bash variable; variables cannot preserve NUL bytes. It may look confusing if printed directly to a terminal because separators are not visible.

A NUL-aware loop can consume it:

```bash
while IFS= read -r -d '' path; do
    printf 'Found %q\n' "$path"
done < <(find /opt/text-practice/tree -type f -print0)
```

`%q` is a Bash display format that makes unusual characters visible; it is not the original raw pathname stream. As Lesson 8 explained, this process substitution does not automatically propagate `find` failures to the loop. For an authoritative report, capture and check the producer separately before publishing the count. The assessment uses fully readable trees.

For a command that accepts many filenames, let `find` build arguments directly:

```bash
find /opt/text-practice/tree -type f -exec wc -c -- {} +
```

`{}` is replaced by pathname arguments. `+` batches them within system argument limits. The `\;` form runs once per match instead. This preserves argument boundaries, although `wc`'s human-readable report is not itself a robust pathname protocol.

Another option is `find ... -print0 | xargs -0 -r command --`. GNU `-r` avoids invoking the command for empty input. Without `-0`, `xargs` interprets whitespace, quotes, and backslashes. Do not insert discovered names into a `sh -c` command string; pass them as positional arguments if a shell wrapper is necessary. Even correctly quoted discovery cannot eliminate filesystem races when other processes rename or replace files.

## Literal Searches with grep

```bash
grep -F -- 'api.v1' /opt/text-practice/events.txt
```

`-F` means fixed-string matching. The dot is ordinary data. `--` ends option parsing, which matters when a pattern starts with `-`. A quoted variable still needs `-F` when it represents a literal string: shell quoting does not disable grep's regular-expression syntax.

| Option | Purpose |
| --- | --- |
| `-n` | Include line numbers |
| `-i` | Ignore case |
| `-v` | Select lines that do not match |
| `-x` | Require the whole line to match |
| `-c` | Count selected lines, not occurrences |
| `-l` | Print names of files with selected lines |
| `-q` | Suppress output and stop when a match is sufficient |
| `-e PATTERN` | Supply a pattern explicitly; repeat for alternatives |
| `-r` | Search directories recursively with grep's traversal policy |

Use `find` when selection rules need finer control. `grep -l` normally separates filenames with newlines; GNU `-Z` changes the filename terminator to NUL. `-z` is different: it changes the input record separator to NUL. Binary-data handling can also change grep output, so do not assume text-search behavior for arbitrary files.

GNU grep normally returns 0 if lines were selected, 1 for no selected lines, and 2 for an error. No-match is often an expected outcome:

```bash
if grep -F -- "$needle" "$file"; then
    status=0
else
    status=$?
fi
case "$status" in
    0) ;;
    1) printf '%s\n' 'No matching records' >&2 ;;
    *) printf '%s\n' 'Search failed' >&2; exit "$status" ;;
esac
```

`|| true` would erase both no-match and real errors. Under `pipefail`, a normal no-match can make a filter pipeline nonzero; decide how that outcome maps to your script's contract. `grep -q` may stop early and can return success after a match even if an error also occurred, so it is not a full input-integrity check.

## Regular Expressions for Structured Matches

`grep` uses basic regular expressions by default; `grep -E` uses extended regular expressions. Extended expressions provide convenient `+`, `?`, `|`, and grouping without the basic-syntax escaping differences.

```bash
grep -E -- '^(INFO|WARN|ERROR) ' events.log
```

The anchor requires a level at the start, the group lists alternatives, and the literal space separates the level from the message. A tab is not that space. In contrast, a bare dot matches any character. Use `[.]` or `\.` for a literal dot in a regex, or choose `-F` when the entire pattern is literal.

Quote regexes so the shell does not interpret their metacharacters. A glob such as `*.log` is not a regex for filenames ending in `.log`; the regex form would be `.*[.]log$`. Keep matching languages separate from the filename expansion rules learned earlier.

## Selecting Fields and Ranges

```bash
cut -f1,3 services.tsv
cut -d ':' -f1 /etc/passwd
head -n 5 events.log
tail -n 5 events.log
```

`cut -f` defaults to tabs. It does not treat every run of whitespace as a delimiter. Empty fields remain meaningful. Records with no delimiter pass through unchanged unless `-s` suppresses them. Missing selected fields contribute no extra invented field. `cut -c` selects character positions; `-b` selects bytes, which can differ for multibyte text.

`head` selects an initial range; `tail` selects the end, and `tail -n +5` starts at the fifth line. `head` preserves an unterminated selected final line. A downstream `head` can close a pipe early; recall the SIGPIPE implications from Lesson 8.

`paste` combines corresponding lines from inputs, usually with tabs. `tr` translates or deletes characters rather than whole words; for example `tr '[:lower:]' '[:upper:]'` transforms character case. These tools suit simple record formats. They do not correctly parse quoted CSV, JSON, or multiline structured records. Dedicated `sed` and `awk` lessons follow, and format-aware parsers remain preferable for formats with richer grammars.

## Counting, Ordering, and Deduplicating

`wc -l` counts newline characters, not every logical record. `printf last | wc -l` gives zero. `wc -w` counts whitespace-delimited words, `wc -c` bytes, and `wc -m` characters. These are different measurements; none is automatically the number of files in newline-delimited `find` output.

```bash
export LC_ALL=C
sort names.txt
sort -n numbers.txt
sort -u names.txt
sort names.txt | uniq -c
```

Default sorting is lexical, so `10` sorts before `2`. `-n` compares numeric values, `-r` reverses ordering, and `-k2,2n` selects the second field as a numeric key. Specify both key endpoints to avoid unintentionally including later fields. `-t` chooses a field delimiter; locale affects comparisons unless fixed explicitly.

`uniq` compares adjacent lines. Sorting first groups duplicates. `uniq -c` prefixes counts with padding, `-d` prints repeated groups, and `-u` prints groups occurring only once. `sort -u` produces distinct records directly. Neither operation preserves the original record order. Blank records are data too.

GNU text tools such as `sort`, `grep`, and `cut` generally terminate an emitted final text record with a newline even when the input's last record lacked one. Do not confuse this normalization with exact-byte copying.

A frequency report should specify both ordering and formatting. For the exercise's restricted service names, a Bash loop can read `uniq -c` output into a count and a name and print an exact tab-separated format. That technique would lose distinctions for arbitrary values with leading whitespace; the service-name contract deliberately excludes them.

## Comparing Sets of Lines

`comm` compares two sorted files. Its three columns represent values only in the first file, only in the second, and in both. Options suppress columns: `comm -12` retains the common column; `-23` retains only the first-file differences.

```bash
export LC_ALL=C
comm -12 <(sort -u left.txt) <(sort -u right.txt)
```

Sorting with `-u` makes each input a set, so duplicate counts do not affect membership. Both sorts and `comm` must use compatible ordering. As with other process substitutions, producer failures need separate handling when input access is uncertain. This compact example assumes readable files and successful sorts; the challenge uses that scope.

`diff` answers a different question: how ordered content differs. It normally returns 0 for equal inputs, 1 for differences, and a greater value for trouble. `comm` does not use its status to signal that sets differ. Choose the tool whose output and status contract matches your question.

## Independent Practice

Create executable ordinary files in `~/workspace`, beginning with `#!/bin/bash`, using LF endings. Use Bash, `find`, `grep`, and coreutils rather than Python, `sed`, or `awk`. These are independent requirements, with no guided walkthrough.

Validate argument count before reading input. Wrong count must produce no stdout, exactly `invalid arguments\n` on stderr, and exit 2. Valid paths are absolute, accessible, and already exist. Do not modify inputs, prompt, or start background jobs. Text is ASCII without NUL; it may end without a newline. Use `LC_ALL=C` for ordering. Stderr must be empty for valid inputs. In the contracts below, `\n` and `\t` denote actual newline and tab characters.

| Script | Contract |
| --- | --- |
| `findlogs.sh DIRECTORY` | Recursively select regular files with case-sensitive basenames ending in `.log`, including hidden names, without following symlinks. Print full paths in C lexical order, each terminated by NUL. Exit 0, including an empty result. |
| `literal.sh PATTERN` | Select stdin lines containing the literal pattern. Print complete selected lines in input order, each with a newline. Empty pattern selects every record. Return 0 if any line was selected, 1 otherwise. |
| `fields.sh` | No arguments. Select tab-separated fields 1 and 3 from each stdin record. Retain empty selected fields, pass delimiter-free records through, and end emitted records with a newline. |
| `unique.sh` | No arguments. Print distinct stdin records in C lexical order, each with a newline. Keep one blank line if present. Empty input produces no output. |
| `frequency.sh` | No arguments. Input consists of nonempty service names matching `[a-z][a-z0-9_-]*`, one per record. Print `COUNT\tNAME\n` once per distinct name, in lexical name order. No padding around the count or tab. Empty input produces no output. Invalid service-name validation is outside this task's scope. |
| `window.sh` | No arguments. Copy the first three stdin lines, or all available lines if fewer. Preserve their bytes, including an unterminated final line. Empty input produces no output. |

All scripts except `literal.sh` return 0 for valid inputs. Inputs are bounded practice data, not an unbounded production stream. The validator checks behavior rather than one exact implementation.

The fixture tree `/opt/text-practice/tree` has seven regular files, five ending in `.log`. It also has a directory ending in `.log`, a file symlink, and a directory symlink; these are excluded under the required policy. A filename contains a newline, so counting displayed output lines is deliberately misleading. `/opt/text-practice/empty` and `/opt/text-practice/other` provide additional search roots.

## Scenario and Challenge

The scenario investigates an incorrect inventory and a service-name search that treats a literal dot as a regex wildcard. Explain the record and matching mistakes before choosing replacements.

The independent challenge combines these ideas: `inventory.sh` counts regular files safely; `summary.sh` counts exact severity prefixes; and `common.sh` finds distinct values shared by two files. The challenge panel defines exact formats, including zero counts and empty intersections. Fixtures include unsorted duplicate values, blank lines, spaces in names, and a final unterminated record.

## Troubleshooting

| Symptom | Likely cause |
| --- | --- |
| `find` sees several patterns instead of one | An unquoted pattern expanded in the invoking shell |
| A `.log` directory appears in a file report | Missing `-type f` or incorrectly grouped predicates |
| One filename counts as multiple files | Newline transport used for arbitrary filenames |
| Searching `api.v1` also finds `apixv1` | Regex matching used where fixed-string matching was intended |
| No-match aborts a normal report | Status 1 treated as an operational error |
| Duplicates remain | `uniq` received nonadjacent duplicates |
| Output order changes between environments | Locale or numeric/lexical comparison was unspecified |
| Fields disappear or merge | Whitespace splitting used instead of the actual delimiter |
| Shared values are missing from `comm` | Inputs were not sorted under the same rules |
| A final record is not counted | Newline count was confused with logical record count |

## Recap and Next Lesson

Choose the discovery scope, matching language, record separator, and output order explicitly. Keep errors separate from valid empty results and preserve the boundaries that downstream commands depend on.

Next: **sed** for stream editing, substitutions, address ranges, and controlled text transformations. The following lesson develops **awk** for field-oriented processing and reports.

## References

- [GNU Findutils — safe filename handling](https://www.gnu.org/software/findutils/manual/html_node/find_html/Safe-File-Name-Handling.html)
- [GNU grep — exit status](https://www.gnu.org/software/grep/manual/html_node/Exit-Status.html)
- [GNU Coreutils — sorting](https://www.gnu.org/software/coreutils/manual/html_node/sort-invocation.html)
- [GNU Coreutils — comm](https://www.gnu.org/software/coreutils/manual/html_node/comm-invocation.html)
