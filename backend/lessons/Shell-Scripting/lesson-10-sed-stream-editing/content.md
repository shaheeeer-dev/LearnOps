## Learning Objectives

- Explain the input cycle, pattern space, and default output behavior of `sed`.
- Select or delete records using line numbers, regex addresses, and ranges.
- Substitute text using flags, delimiters, captures, and back-references.
- Distinguish shell quoting, regex syntax, and replacement syntax.
- Preview edits and organize reusable multi-command programs.
- Use multiline commands and branching for stateful stream transformations.

## From Filtering to Editing

Lesson 9 selected files and records. `sed`, the stream editor, transforms records as they pass through a program. It is useful for repeatable edits to line-oriented text: removing comments, selecting a block, rewriting a simple assignment, or masking a field before displaying a log.

Start with stdout previews. Reading a file through sed does not normally change the source. In-place editing is a separate choice with separate risks. This lesson uses GNU sed in the Linux lab; options and edge cases can differ on other systems.

## The sed Processing Cycle

In the ordinary cycle, sed reads one input record into **pattern space**, applies the script's commands in order, prints the resulting pattern space unless automatic printing is disabled, then starts another cycle. The input newline is normally removed while the record is in pattern space and restored on output. Multiline commands can introduce embedded newlines into that space.

```bash
printf '%s\n' 'old value' 'unchanged' | sed 's/old/new/'
```

The result is `new value` followed by `unchanged`. No match on the second record means the record remains unchanged; it does not mean the script failed.

Pattern space is the working buffer. **Hold space** is a second buffer for retaining data between cycles. Neither is a shell variable. A shell variable named `line` does not automatically become available inside a quoted sed program.

## Default Printing and Explicit Selection

```bash
sed -n '/WARN/p' events.log
```

`-n` disables automatic printing. `/WARN/` is an address, and `p` explicitly prints the selected pattern space. Without `-n`, matching records would usually appear twice: once from `p` and once from automatic printing. Nonmatching records would still appear once.

`d` deletes the current pattern space and starts the next cycle without the normal final print. It does not delete the input file.

```bash
sed '/^#/d' settings.conf
```

This removes records beginning directly with `#`. It does not remove indented comments; address exactly what the format permits. `q` exits early and, unless `-n` is active, normally prints the current pattern space before stopping. Early exit can close an upstream pipe, with the SIGPIPE implications from Lesson 8.

## Addresses, Ranges, and Groups

| Address | Records selected |
| --- | --- |
| `4` | Fourth record |
| `$` | Final record |
| `/pattern/` | Records matching a regex |
| `3,7` | Records three through seven, inclusive |
| `/START/,/STOP/` | From a START match through a later STOP match, inclusive |
| `/pattern/!` | Records not matching the address |

```bash
sed -n '2,4p' events.log
sed -n '$p' events.log
sed '/^[[:blank:]]*$/d' notes.txt
```

Numeric line numbering normally continues across multiple input files. GNU `-s` treats files separately, and in-place editing also affects this behavior. Do not assume a range starts over for each file in an ordinary multi-file invocation.

A regex range stays active until its ending address matches; an unmatched start extends through end-of-input. For a regex ending address, checking starts on the record after the start match. Ranges can recur later in the stream. They are not nested block parsers.

Group commands when an address should control several operations:

```bash
sed '/^START$/,/^STOP$/ {
    s/old/new/g
    s/[[:blank:]]*$//
}' report.txt
```

Both operations apply only inside selected ranges. The endpoints are included unless you delete or otherwise exclude them. Anchors matter: `^START$` selects an exact marker record; `/START/` also matches prose containing that word.

`-e` supplies additional commands, and `-f` reads a script file:

```bash
sed -e 's/old/new/g' -e '/^DEBUG /d' events.log
sed -f transform.sed events.log
```

Commands run in order. A later command sees earlier edits to pattern space. Separate complex commands with newlines in a script file instead of building an unreadable one-liner.

## Substitution and Flags

The basic form is `s/REGEX/REPLACEMENT/FLAGS`.

```bash
sed 's/cat/dog/' notes.txt
sed 's/cat/dog/g' notes.txt
sed 's/cat/dog/2' notes.txt
```

The first replaces the first match in each pattern space, the second replaces all nonoverlapping matches, and the third replaces the second occurrence only. Avoid casually combining numeric flags with `g`; implementations differ in details. GNU `I` is a case-insensitive matching extension, not a portability guarantee.

With `-n`, a substitution's `p` flag prints records on which a substitution succeeded:

```bash
sed -n 's/^host=/server=/p' settings.conf
```

Success means the pattern matched for the substitution, even if the replacement text is identical. This is different from the command `p`, which prints whenever execution reaches it.

Choose another delimiter to reduce escaping in paths:

```bash
sed 's|/srv/old/|/srv/new/|g' paths.txt
```

A new delimiter does not make the regex or replacement literal. The chosen delimiter itself must be escaped if it occurs as data inside either part.

## Basic and Extended Regexes

sed uses basic regular expressions by default. `-E` enables extended regexes, making grouping and operators such as `+`, `?`, and `|` easier to read.

```bash
sed -E 's/^([a-z]+):([0-9]+)$/\2 -> \1/' records.txt
```

The first pair of parentheses captures a lowercase name, the second captures digits. `\1` and `\2` reference them in replacement text. Captured digits remain text, so `007` stays `007` unless another operation changes it.

In basic syntax, groups use `\(...\)`. Do not mix basic and extended syntax accidentally. A dot is a regex wildcard; `[.]` or `\.` matches a literal dot. `*` repeats the preceding expression, so shell globs cannot be pasted in as regexes.

Regex matching is greedy within its rules. A pattern like `.*` can consume more than intended. Use explicit boundaries or character classes such as `[^,]*` for simple comma-free fields. This still does not parse quoted CSV, nested structures, or JSON correctly.

The lab uses `LC_ALL=C`, which makes ASCII character classes and comparisons predictable. `[:blank:]` means horizontal blanks such as spaces and tabs; `[:space:]` includes additional whitespace. In the exercises, records contain no embedded newline until you deliberately use multiline commands.

## Replacement Text Is Its Own Language

In replacement text:

- `&` inserts the entire matched text.
- `\1` through `\9` refer to captured groups.
- An escaped delimiter represents that delimiter.
- Backslashes participate in escaping rather than always representing literal data.

```bash
printf '%s\n' 'job=42' | sed 's/[0-9][0-9]*/[&]/'
```

This prints `job=[42]`. To insert a literal ampersand, write `\&` in a single-quoted sed program.

There are three distinct interpretation steps to consider: the shell forms arguments, sed interprets the regex, and sed interprets the replacement. Double-quoting a variable protects shell argument boundaries but does not disable sed's replacement operators.

For a single-line literal replacement with `|` as the delimiter, escape backslashes first, then ampersands and pipes:

```bash
replacement=$value
replacement=${replacement//\\/\\\\}
replacement=${replacement//&/\\&}
replacement=${replacement//|/\\|}
sed "s|^label=.*$|label=$replacement|"
```

The allowed value here excludes CR, LF, and NUL. Newline-containing values need a different design. This preparation is for replacement text only; it is **not** a general regex-escaping function. Do not interpolate untrusted values into an arbitrary sed program or use `eval` to construct it.

A dollar expression inside the expanded variable remains data; the shell does not recursively execute `$(...)` stored in a variable. sed metacharacters still need escaping as shown.

## Inserting, Changing, and Translating Text

`a` appends text after a selected record, `i` inserts before it, and `c` replaces selected text. A portable script-file style puts inserted text on the next line after a backslash:

```sed
/^HEADER$/a\
generated report
```

GNU sed accepts additional convenient forms, but use explicit script files when portability matters. Insertion timing and multiline text syntax are easier to review there.

`y/abc/ABC/` translates characters one-to-one, unlike `s`, which matches regexes. `=` prints the current input line number as a separate output record. `l` displays pattern space with escapes, useful for inspecting tabs and embedded newlines. `r` and `w` read or write files; those introduce filesystem effects and are unnecessary for this lesson's stream-only exercises. GNU substitution `e` can execute commands and must never be used to interpret untrusted replacement data.

## Previewing File Edits Safely

```bash
sed -f transform.sed settings.conf > settings.preview
diff -u settings.conf settings.preview
```

Inspect both the output and the transformation's status. `diff` returning 1 means differences were found, not that the preview command failed. sed normally returns success even when no address or substitution matched. If a required key must change exactly once, check that condition separately.

Never redirect output back onto the source file with `sed ... file > file`; the shell can truncate it before sed reads. GNU `sed -i.bak ... file` performs an in-place rewrite and creates a backup suffix, but preview first. In particular, `-n -i` with a program that never prints can replace the file with empty output.

In-place editing works through file replacement, so symlink, hard-link, metadata, and permission behavior requires care. GNU and BSD option syntax also differs. Retaining a backup does not replace validating the result or having a recovery plan. All assessed scripts here transform stdin to stdout and leave files alone.

## Multiline Pattern Space

| Command | Behavior |
| --- | --- |
| `n` | Prints current pattern space unless `-n`, reads the next record, and continues the program |
| `N` | Appends the next record, separated by an embedded newline |
| `p` | Prints the entire pattern space |
| `P` | Prints through the first embedded newline, or all of pattern space if there is none |
| `d` | Deletes pattern space and starts a new input cycle |
| `D` | Removes through the first embedded newline and restarts the program with remaining data; otherwise acts like `d` |

Use an end-of-input guard when reading ahead:

```bash
sed '$!N; s/\n/ | /' records.txt
```

This joins pairs with ` | `, leaving an unpaired final record alone. `$!` prevents `N` from requesting a record beyond the last one. This is an illustration, not a general delimiter-safe serialization format.

For a sliding window, `P` can emit its first record and `D` can retain the remaining record for another comparison. This makes adjacent-record transformations possible without sorting or collecting the entire input.

Hold-space commands add another form of memory: `h` copies pattern to hold space, `H` appends it, `g` copies hold to pattern space, `G` appends hold space, and `x` exchanges the buffers. Appending introduces a newline, including when the destination started empty, so inspect the exact buffer contents.

## Labels and Branches

`:name` defines a label. `b name` branches unconditionally, and `t name` branches if a substitution succeeded since the last input read or executed `t` test. A label-free branch goes to the end of the script, where normal cycle behavior applies.

```sed
:again
s/  / /
t again
```

This reduces runs of literal spaces by repeating a substitution while it can still match. It intentionally changes spacing and would be inappropriate where whitespace is meaningful. Every branch loop needs a reason it will terminate; a successful substitution that leaves a match unchanged can loop indefinitely.

Prefer a simple command when it expresses the task directly. Multiline state and branching are useful tools, but `awk` is usually clearer for substantial field-based arithmetic and reporting, and structured formats deserve proper parsers.

## Independent Practice

Create ordinary executable Bash scripts in `~/workspace`, each beginning with `#!/bin/bash` and using LF endings. Use **sed** for the transformations. Bash may validate arguments and escape literal replacements. Do not implement the transformations using Python, `awk`, `grep`, `sort`, or `uniq`. These are requirements-based exercises without a guided walkthrough.

**Shared contract:** wrong argument count produces no stdout, exactly `invalid arguments\n` on stderr, and exit 2 before reading stdin. Valid invocations exit 0 with empty stderr, including when nothing matches. Inputs are ASCII without NUL or CR, and all graded records end with a newline. Empty stdin is valid and produces no output. Preserve record order. Do not modify files, prompt, or start background work. The lab runs GNU sed in the C locale.

| Script | Exact requirement |
| --- | --- |
| `upgrade.sh` | No arguments. Replace every literal `http://` occurrence with `https://`. Leave existing `https://`, uppercase `HTTP://`, and all other text unchanged. |
| `errors.sh` | No arguments. Print only records starting with `ERROR` and one literal space. Print each selected record once. A tab, leading indentation, or bare `ERROR` does not match. |
| `clean.sh` | No arguments. Remove records containing only spaces/tabs or nothing, and records whose first nonblank character is `#`. Preserve other records exactly, including their indentation and trailing whitespace. |
| `ports.sh` | No arguments. Accept only whole records matching `([a-z][a-z0-9_-]*):([0-9]+)`. Output `service=digits`, keeping leading zeros. Discard all other records. |
| `section.sh` | No arguments. Select each range from exact `BEGIN` to the first subsequent exact `END`. Exclude all exact `BEGIN` and `END` records in selected ranges. Keep other selected records, including blanks. Ignore outside records; an unmatched BEGIN extends to EOF. Repeated BEGIN inside an active range does not create nesting. |
| `redact.sh` | No arguments. Replace every substring `token=` followed by one or more non-whitespace characters with `token=[REDACTED]`. Leave empty `token=` unchanged. Matching is case-sensitive and does not require a word boundary, so `xtoken=a` becomes `xtoken=[REDACTED]`. |

Useful fixtures are in `/opt/sed-practice/config.txt` and `events.txt`. Validation supplies additional stdin examples; hardcoding the fixtures is not sufficient. The validator checks observable behavior rather than one exact sed program. Use the requested techniques to practice the lesson.

## Scenario and Challenge

The scenario previews a broken destination replacement containing `&` and shows why shell quotes alone are insufficient. The supplied script does not edit the configuration file.

The challenge has three independent scripts: normalize restricted assignments, insert a literal destination value safely, and collapse consecutive identical records while preserving order. The challenge panel specifies the grammar, empty-value behavior, and exact argument counts. Nonadjacent duplicates must remain; this is not a sorting exercise. No walkthrough is provided.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Matching records printed twice | Both explicit and automatic printing are active |
| Nonmatching records disappear | `-n` is active without a print path for them |
| Only one occurrence changes | Substitution lacks `g` |
| Old text appears inside the replacement | A literal ampersand was not escaped |
| Captures appear as text or fail | Basic and extended grouping syntax were mixed |
| Too much of a record matches | Pattern is too broad or missing anchors |
| Unrelated section changes | A range includes its endpoints or extends to EOF |
| Output loses indentation | A cleanup expression removes more than the contract permits |
| Empty file after an edit | In-place editing suppressed all output, or shell redirection truncated the source |
| Script hangs | A branch loop can keep succeeding without reducing its input |

## Recap and Next Lesson

Understand each cycle before adding commands: which buffer is changing, which address is active, and what gets printed. Separate literal data from regex and replacement syntax, and verify previews before rewriting files.

Next: **awk** for field-oriented transformations, numeric calculations, aggregations, and structured text reports.

## References

- [GNU sed manual](https://www.gnu.org/software/sed/manual/sed.html)
- [GNU sed — substitution command](https://www.gnu.org/software/sed/manual/html_node/The-_0022s_0022-Command.html)
- [GNU sed — execution cycle](https://www.gnu.org/software/sed/manual/html_node/Execution-Cycle.html)
