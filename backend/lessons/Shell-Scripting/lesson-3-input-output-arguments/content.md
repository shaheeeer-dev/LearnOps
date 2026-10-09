## Learning Objectives

- Pass values through positional arguments and preserve their boundaries.
- Distinguish `$0`, `$#`, `$1`, `${10}`, `"$@"`, and `"$*"`.
- Forward arguments and consume a leading argument with `shift`.
- Read a line without losing whitespace or backslashes.
- Separate standard output, standard error, and exit status.
- Use basic input and output redirection to make scripts reusable.

## A Script Has an Interface

A useful script needs a clear agreement with its caller: where input comes from, what output means, and how failure is reported. This lesson introduces that interface. Lesson 2's quoting rules still apply to every value you receive.

There are three common input sources:

| Source | Example use | How a script receives it |
| --- | --- | --- |
| Arguments | A filename or release name for one invocation | Positional parameters such as `$1` |
| Environment | Configuration inherited from a parent process | Exported variables |
| Standard input | A line, a redirected file, or another command's output | `read`, `cat`, or another input-reading command |

Choose a predictable interface rather than making a script guess. Arguments are not automatically lines on standard input, and exported variables are not positional parameters.

## Positional Arguments

Consider this invocation:

```bash
./inspect-job.sh 'nightly backup' staging
```

The calling shell removes syntactic quotes and passes two arguments. The script sees `nightly backup` as the first value and `staging` as the second. Without the quotes, the space would separate two words before the script even starts.

| Parameter | Meaning inside the script |
| --- | --- |
| `$0` | Script invocation name or path; not necessarily an absolute path |
| `$1` through `$9` | The corresponding arguments |
| `${10}` | The tenth argument; `$10` means `$1` followed by a literal `0` |
| `$#` | Number of positional arguments, excluding `$0` |
| `"$@"` | Each positional argument preserved as a separate argument |
| `"$*"` | All positional arguments joined into one word using the first character of `IFS` |

```bash
printf 'Job: %s\n' "${1-unnamed}"
printf 'Arguments: %s\n' "$#"
```

`${1-unnamed}` uses a default when the first argument is missing, but preserves an explicitly empty first argument. `${1:-unnamed}` defaults both cases. A caller can supply an empty argument with `''`; it still counts toward `$#`.

Use braces for multi-digit positions and quote expansions when passing their values onward. Never interpret `$0` as a trusted location for every resource your script needs.

## Forwarding Arguments Without Changing Them

A wrapper often delegates work to another program:

```bash
#!/bin/bash
/usr/bin/printf '<%s>\n' "$@"
```

`"$@"` preserves spaces, empty values, wildcard characters, and the number of arguments. Unquoted `$@` can split and expand those values again. `"$*"` joins them, which changes the interface.

With no arguments, `"$@"` contributes zero arguments. The receiving command decides what that means: for example, `printf '<%s>\n'` still prints `<>` because its format requests a value. Do not infer argument count just by counting such output lines. Use `$#` or an explicit receiver contract.

A literal wildcard must be quoted by the caller too:

```bash
./inspect-job.sh '*.log'
```

Once the calling shell has expanded an unquoted pattern into filenames, the receiving script cannot recover the original intended pattern.

## Consuming a Leading Argument

`shift` discards `$1`, moves the remaining positional parameters down, and updates `$#`. It leaves `$0` unchanged. `shift 2` removes two leading arguments. Shifting beyond the number available fails.

```bash
#!/bin/bash
mode=${1:?Supply a mode}
shift
printf 'Mode: %s\n' "$mode"
printf 'Remaining arguments: %s\n' "$#"
```

The required-value expansion was introduced in Lesson 2. It rejects both missing and empty values here. This example does not parse options: `-v` and `--output` are ordinary strings until your script gives them meaning. Full option parsing and `getopts` belong in the later CLI-tools lesson.

Many external tools recognize `--` as the end of options, for example `cat -- "$filename"`. This is a tool convention, not a universal Bash rule. Check the command's interface, and preserve quoted filenames even when using `--`.

## Standard Streams

Every process normally starts with three open streams:

| Descriptor | Name | Purpose |
| --- | --- | --- |
| 0 | stdin | Data the process reads |
| 1 | stdout | Its useful result |
| 2 | stderr | Diagnostics and status messages |

Exit status is separate from all three streams. Printing an error message does not automatically make a script fail, and a nonzero exit status does not automatically print a message.

```bash
printf '%s\n' 'record accepted'
printf '%s\n' 'Processing finished' >&2
```

The second command duplicates stderr onto that command's stdout, so its message is written to stderr. Keep progress messages away from machine-readable stdout, especially when another program will consume the result.

## Reading One Line Reliably

```bash
IFS= read -r note
printf '<%s>\n' "$note"
```

`read` consumes a line from stdin and removes its terminating newline. `IFS=` for this invocation prevents leading and trailing whitespace from being trimmed or split into fields. `-r` makes backslashes ordinary input instead of escape characters. Quote the captured value when using it.

An empty line is valid input: `read` succeeds and stores an empty string. End-of-file before a complete line is different: `read` returns nonzero, even though it may have stored a final unterminated fragment. A closed stream should not be treated as an intentionally submitted empty line.

For these exercises, only newline-terminated lines are accepted. A minimal guard is:

```bash
IFS= read -r note || exit 1
printf '%s\n' "$note"
```

`||` runs the command on its right only when the command on its left fails. This small guard prevents a script from continuing with missing input. Lesson 4 develops conditions and decision making; you do not need a full `if` statement for this lesson's tasks.

Bash also offers `read -p` for a prompt, `-s` for suppressing terminal echo, and `-t` for a timeout. Interactive prompting should be an explicit design choice. Suppressing echo does not make the resulting variable a secure storage system. The independent exercises use stdin without prompts so they work with redirected files and automated callers.

## Basic Redirection

```bash
./inspect-job.sh 'nightly backup' > result.txt
./inspect-job.sh 'nightly backup' 2> diagnostics.txt
./inspect-job.sh 'nightly backup' >> history.txt
./read-note.sh < note.txt
```

- `>` creates or truncates the destination before the command runs.
- `>>` appends instead of replacing existing contents.
- `2>` redirects stderr independently of stdout.
- `<` supplies a file as standard input; it does not pass the filename as `$1`.

Quote variable filenames: `cat < "$filename"` connects a file to stdin while keeping a filename containing spaces together. Do not redirect output onto a file you are simultaneously trying to read: truncation can destroy the input before the reading command starts.

A pipe connects one command's stdout to another's stdin:

```bash
printf '%s\n' 'a note with spaces' | ./read-note.sh
```

This is a convenient way to test one-line input. Pipelines, descriptor ordering, combined streams, and pipeline status are covered in depth in the later data-flow lesson.

## Test the Contract, Not Just a Happy Path

Before considering a script ready, test its intended interface with a normal value, a value with spaces, an empty value, a literal wildcard, and missing input. For line readers, distinguish an empty line from immediate EOF. For argument forwarding, distinguish zero arguments from one empty argument.

Capture stdout and stderr separately when diagnosing unexpected output. Read `$?` immediately after the script if you need its exit status; another command replaces that status. Syntax checking with `bash -n` is useful, but does not test these runtime behaviors.

Treat input as data. Do not use `eval` to interpret supplied strings as commands. Avoid passing secrets as command-line arguments: they may be exposed in process listings or shell history.

## Independent Practice

Create the scripts in `~/workspace`. Use `#!/bin/bash`, ordinary executable files, and LF line endings. There are no solution scripts or step-by-step walkthroughs. Do not prompt, create output files, start background work, or change directories. Each printed line must end in a newline. Success means exit zero and empty stderr unless specified otherwise.

| Script | Requirements |
| --- | --- |
| `arguments.sh` | Print three lines: argument count, first argument, and second argument. For each missing position print `missing`; preserve explicitly empty arguments. Extra arguments affect only the count. |
| `forward.sh` | Pass every argument unchanged to `/opt/io-practice/show-args.sh` and print only the helper's output. |
| `line.sh` | Read one complete line from stdin without trimming whitespace or interpreting backslashes, and print that value. For EOF or an unterminated line, print nothing and exit 1. Ignore later lines. |
| `streams.sh` | Given one argument, print its value to stdout and `delivery complete` to stderr, then exit zero. |
| `file.sh` | Given a readable file path as the first argument, copy its contents exactly to stdout, including whether its final newline is present. |

The argument helper prints `argc=<count>` and then each argument enclosed in angle brackets on its own line; with zero arguments it prints only `argc=0`. It is supplied as an interface to call, not as a script you need to recreate or edit. Files in `/opt/io-practice` provide local input examples. Validation uses multiple argument sets, file paths, and stdin values.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| A filename becomes several arguments | Quoting at both the caller and receiver |
| An empty value disappears in a wrapper | Whether forwarding uses `"$@"` |
| Many arguments become one | Whether `"$*"` joined them |
| Backslashes or edge spaces disappear | `read -r` and its `IFS` setting |
| A line reader appears stuck | Whether stdin supplies a newline or EOF |
| An automated consumer receives progress text | Whether diagnostics were sent to stderr |
| A saved file is empty after a command fails | Whether `>` truncated it before execution |
| A missing input is reported as success | Whether the reader's failure was handled |

## Independent Challenge

Build a dispatch script that consumes a leading label before forwarding the remaining arguments, a two-line record reader that rejects incomplete input, and a file-report script with separate diagnostics. Follow the challenge's exact requirements and test the boundary cases without a walkthrough.

Next: **Conditions & Decision Making** — make deliberate choices based on values, files, and command results.

## Further Reading

- [GNU Bash manual — positional parameters](https://www.gnu.org/software/bash/manual/html_node/Positional-Parameters.html)
- [GNU Bash manual — special parameters](https://www.gnu.org/software/bash/manual/html_node/Special-Parameters.html)
- [GNU Bash manual — Bash builtins, including read](https://www.gnu.org/software/bash/manual/html_node/Bash-Builtins.html)
- [GNU Bash manual — redirections](https://www.gnu.org/software/bash/manual/html_node/Redirections.html)
