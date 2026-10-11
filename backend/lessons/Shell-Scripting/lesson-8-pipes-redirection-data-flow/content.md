## Learning Objectives

- Route stdin, stdout, and stderr using file descriptors and redirections.
- Connect commands with pipes while preserving failure information.
- Keep loop state in the current shell and preserve text record boundaries.
- Choose input redirection, command substitution, or process substitution deliberately.
- Supply literal multiline input with here-documents.
- Save and display streams with `tee`, choosing overwrite or append explicitly.

## From Values to Streams

Lesson 7 preserved individual values in strings and arrays. This lesson connects programs without first collecting all their output in a variable. A stream is a sequence of bytes; a newline becomes a record boundary only because the producer and consumer agree to treat it that way.

A reliable command has three separate contracts: the data it produces, the diagnostics it reports, and the status it returns. A file containing some output does not prove that the command succeeded. A failed export might already have written half its records.

The examples use Bash and common Linux tools. The independent exercises use the lab's supplied producer instead of a real service, so you can explore failures without network access or production changes.

## Standard Streams and File Descriptors

A file descriptor is a numbered handle to an open input or output destination.

| Descriptor | Name | Typical use |
| --- | --- | --- |
| `0` | stdin | Data read by the command |
| `1` | stdout | Results another program can consume |
| `2` | stderr | Diagnostics and progress messages |

In a terminal, both output streams often appear in the same window. They are still separate. A pipeline normally sends only stdout to the next command.

```bash
printf '%s\n' 'service=payments'
printf '%s\n' 'Checking configuration' >&2
```

The first line is machine-readable output. The second line explains activity to the operator without becoming input to the next program. A successful command can write a diagnostic; a failing command can have empty stderr. Check its exit status independently.

## Input, Overwrite, and Append

```bash
cat < records.txt
printf '%s\n' 'first run' > history.txt
printf '%s\n' 'another run' >> history.txt
```

`<` opens a file as stdin. `>` creates a file or truncates an existing one before the command runs. `>>` creates or appends. These redirections are performed by the shell, not by `cat` or `printf`.

Always quote a path supplied as data:

```bash
output='reports/nightly job.txt'
printf '%s\n' 'complete' > "$output"
```

The parent directory must already exist. A redirection failure prevents that command from running and gives a nonzero status. Do not assume a producer ran just because the shell attempted to redirect its output.

Never transform a file into itself with `sort input.txt > input.txt`: the shell can truncate the input before `sort` reads it. Write to a separate file, verify success, and only then decide whether to replace the original. Atomic replacement and cleanup are covered later in the course.

`set -o noclobber` makes ordinary `>` refuse to overwrite existing regular files. `>|` explicitly overrides it. This is an optional safeguard, not a backup system; the exercise contracts deliberately require overwriting selected outputs.

## Redirecting Errors and Understanding Order

```bash
command > results.txt 2> errors.txt
command > combined.log 2>&1
command 2>&1 > results.txt
```

Read each redirection from left to right:

| Form | stdout destination | stderr destination |
| --- | --- | --- |
| `>results.txt 2>errors.txt` | results.txt | errors.txt |
| `>combined.log 2>&1` | combined.log | same open destination as stdout |
| `2>&1 >results.txt` | results.txt | stdout's original destination |

`2>&1` duplicates stdout's **current** destination onto stderr. It does not create a permanent link that follows later changes to stdout. With a terminal as the original destination, the third form leaves diagnostics on that terminal.

`2>1` is different: it opens a file named `1` for stderr. The ampersand in `2>&1` is meaningful syntax.

Bash also supports `&>file` for both streams and `&>>file` to append both. The explicit `>file 2>&1` form makes the order easier to inspect and works in more shells.

Use `/dev/null` when output is intentionally irrelevant:

```bash
command > /dev/null       # discard stdout, retain diagnostics
command > /dev/null 2>&1  # discard both streams
```

Discarding a diagnostic does not turn a failure into success. Avoid hiding the only explanation of a failed automation step.

## Groups and Additional Descriptors

A group lets several commands share a redirection:

```bash
{
    printf '%s\n' 'report begins'
    printf '%s\n' 'report ends'
} > report.txt
```

Braces execute in the current shell. Parentheses create a subshell; variable or directory changes inside them do not persist outside. Keep spaces around braces and a newline or semicolon before `}`.

For a longer script, you can open a separate descriptor rather than redirect every message:

```bash
exec 3>> audit.log
printf '%s\n' 'started' >&3
printf '%s\n' 'finished' >&3
exec 3>&-
```

Here `exec` has no command, so it changes the current shell's descriptors. `3>&-` closes descriptor 3. `exec >file` similarly redirects subsequent stdout until restored or the shell exits; use this carefully when a script still needs to return data to its caller. Bash also supports allocated descriptor variables such as `exec {log_fd}>>audit.log`, writing with `>&"$log_fd"`, and closing with `exec {log_fd}>&-`.

## Pipes Connect Concurrent Commands

```bash
printf '%s\n' apple pear apple | sort | uniq
```

`|` connects one command's stdout to the next command's stdin. `sort` orders lines, and `uniq` removes adjacent duplicate lines. This produces one `apple` line and one `pear` line. Detailed filtering and searching belong to Lesson 9.

Pipeline stages can run concurrently. A pipe has bounded buffering; when a consumer is slow, the producer can block until space becomes available. Output is not necessarily displayed immediately because individual programs may buffer it too.

```bash
producer 2> errors.log | consumer
producer 2>&1 | consumer
```

The first form keeps diagnostics out of the data stream. The second deliberately lets the consumer receive both streams. Bash's `|&` is shorthand for piping both; its implicit stderr duplication happens after explicit command redirections, which can surprise readers when forms are mixed. Prefer the explicit form while learning.

A redirection on a pipeline stage can replace its pipe destination. In `producer >data.txt | consumer`, producer stdout goes to the file and the consumer normally sees end-of-file. Pipes and redirections are connections, not instructions to duplicate data. Use `tee` to duplicate it.

Independent processes do not guarantee a global ordering of stdout and stderr messages. Buffering can change observed order even when they share a destination. The exercise producer uses sequential Bash `printf` calls so its small fixture output has a defined order.

## Pipeline Status and pipefail

By default, a pipeline's status is the last stage's status:

```bash
bash -c 'printf "%s\n" partial; exit 9' | cat
status=$?
printf 'status=%s\n' "$status"
```

If `cat` succeeds, the status is `0`, despite the producer exiting `9`.

```bash
set -o pipefail
bash -c 'printf "%s\n" partial; exit 9' | cat
status=$?
printf 'status=%s\n' "$status"
```

Now the status is `9`. With `pipefail`, Bash returns the rightmost nonzero stage status, or zero if every stage succeeds. It does not necessarily return the first failure, terminate every stage immediately, roll back file writes, or remove partial output.

`set -e` is a separate option with context-dependent behavior. Do not add it and assume every failure is handled. When intentionally inspecting failing pipelines, arrange explicit handling and capture the status immediately. Error handling receives its own later lesson.

A consumer that exits early, such as `head`, can close the pipe while a producer is still writing. The producer may receive `SIGPIPE`; Bash commonly reports `141` for termination by signal 13. With `pipefail`, an intentional short read can therefore make a pipeline nonzero. Decide whether early termination is acceptable for that operation rather than blindly suppressing errors.

## PIPESTATUS Identifies the Stage

Bash's `PIPESTATUS` array holds each stage's exit status, in pipeline order.

```bash
bash -c 'exit 6' | cat
stages=("${PIPESTATUS[@]}")
printf 'source=%s sink=%s\n' "${stages[0]}" "${stages[1]}"
```

Copy the whole array immediately. A logging command, `:`, or even `status=$?` replaces `PIPESTATUS`. Reading the first element into one variable and the second into another in separate commands loses the original second value. Save the array once, then inspect its copy.

If both the aggregate status and per-stage results are needed, derive the aggregate from the saved array using the documented policy. `PIPESTATUS` is a Bash feature; do not run these scripts with `sh`.

## Keeping Loop State and Record Boundaries

This commonly prints zero in Bash's normal pipeline configuration:

```bash
count=0
printf '%s\n' a b | while IFS= read -r line; do
    count=$((count + 1))
done
printf '%s\n' "$count"
```

The loop normally runs in a pipeline subshell. Its updated count does not reach the parent. Bash has a `lastpipe` option under specific job-control conditions, but scripts should not assume it is enabled.

Redirect a file into the loop instead:

```bash
count=0
while IFS= read -r line || [[ -n "$line" ]]; do
    count=$((count + 1))
done < records.txt
printf '%s\n' "$count"
```

A script whose stdin already supplies the records can use that loop without the final `< records.txt`. `IFS=` preserves surrounding whitespace, `-r` preserves backslashes, and the extra condition handles a final nonempty record without a newline. Blank records still count. Empty input contains zero records; `a\n\n` contains two records, not three.

Do not use `for line in $(cat file)` for records. It performs word splitting, loses blank lines, and may expand wildcard text into filenames. Text record loops do not handle arbitrary binary data or filenames containing embedded newlines; later file-processing work introduces NUL-delimited interfaces.

## Command Substitution and Process Substitution

Command substitution collects stdout into a value:

```bash
value=$(printf 'ready\n\n')
printf '<%s>\n' "$value"
```

This prints `<ready>` because substitution removes all trailing newlines. Stderr is not captured unless redirected. The output must fit in memory, and Bash variables cannot store NUL bytes. Use a stream or a file when exact bytes matter.

Process substitution exposes a command's input or output through a filename-like path:

```bash
while IFS= read -r line; do
    printf '<%s>\n' "$line"
done < <(printf '%s\n' 'one value' 'another value')

diff <(printf '%s\n' a b) <(printf '%s\n' a c)
```

In `< <(...)`, the first `<` redirects stdin; `<(...)` supplies the generated path. There must be no space between `<` and `(` inside the substitution. `>(consumer)` is the corresponding output form.

The loop stays in the current shell, but the process-substitution command runs asynchronously. Its failure is not automatically the loop's or `diff`'s status, and `pipefail` does not aggregate it as a foreground pipeline stage. `diff` returning 1 means the compared streams differ; it does not tell you whether each producer succeeded. For critical exports, prefer a design where you explicitly observe producer completion before accepting the result. Synchronization is covered later with background processes.

## Here-Documents and Here-Strings

A here-document supplies multiline stdin without a separate source file:

```bash
cat <<'CONFIG'
service=payments
home=$HOME
check=$(whoami)
CONFIG
```

Because the delimiter is quoted, the dollar expressions are literal text. With an unquoted delimiter, parameter expansion, command substitution, and arithmetic expansion are active in the body. Choose deliberately when generating configuration that another program will interpret later.

The closing delimiter must appear on its own line with no trailing spaces. `<<-` strips leading **tabs**, not spaces, from the body and delimiter lines. The closing delimiter is syntax, not an output record. The shown body ends with a newline.

A here-string supplies one expanded value and adds a newline:

```bash
read -r first second <<< 'north south'
```

This is convenient for text parsing, but it is not an exact-byte transfer. In particular, an empty here-string supplies one newline, whereas empty stdin supplies no bytes. Use `printf '%s' "$value"` when you deliberately need no added newline, with the usual variable limitations in mind.

## tee Displays and Saves a Stream

```bash
printf '%s\n' 'job started' | tee -- run.log
printf '%s\n' 'job finished' | tee -a -- run.log
```

`tee` copies stdin to stdout and each named file. It overwrites by default; `-a` appends. `--` ends option parsing so a filename beginning with `-` is treated as data. Quote variable filenames too.

It does not capture stderr by itself. Choose whether diagnostics should go to a separate file or enter the pipe before `tee`. Remember that a successful `tee` only proves its copying step succeeded: observe the upstream status too. A logging destination can also fail, so do not discard the status of the copying stage.

Avoid routing an exact stream through `$(...)` just to print it again; that strips trailing newlines. `tee` and `cat` can preserve bytes without storing them in a shell variable.

## Independent Practice

Create ordinary executable scripts in `~/workspace` with `#!/bin/bash` and LF line endings. These are requirements-based exercises, not a guided walkthrough. Use Bash, the supplied producer, and standard tools such as `cat`, `tr`, and `tee`; do not delegate the scripts to Python, `awk`, or `sed`.

**Shared contract:** validate the argument count before accessing arguments, running the producer, or writing files. Wrong argument count or an unsupported mode produces no stdout, writes exactly `invalid arguments\n` to stderr, exits `2`, and leaves existing output files unchanged. No prompts, directory changes, extra messages, or background jobs. Valid directory arguments exist and are writable, and may contain spaces. The graded file destinations are ordinary writable files with existing parent directories; unavailable-path recovery is outside this lesson's assessment.

`/opt/flow-practice/producer.sh` is the required source for tasks involving the producer. Invoke it rather than recreating its output:

| Mode | stdout bytes | stderr bytes | Exit status |
| --- | --- | --- | --- |
| `ok` | `alpha\nbeta\n` | `producer ready\n` | 0 |
| `fail` | `partial\n` | `producer failed\n` | 7 |

In this table, `\n` denotes an actual newline. Both modes deliberately emit diagnostics. For uppercase conversion, use `tr '[:lower:]' '[:upper:]'`; assessment runs in the C locale.

| Script | Required behavior |
| --- | --- |
| `streams.sh VALUE` | Print `data=<VALUE>\n` on stdout and `received\n` on stderr, exit 0. Preserve the value, including an empty string, spaces, percent signs, and backslashes. |
| `route.sh DIRECTORY` | Run the producer in `ok` mode. Overwrite `DIRECTORY/stdout.txt` and `DIRECTORY/stderr.txt` with the separate streams. Emit no terminal output; exit 0. |
| `count.sh` | Accept no arguments. Count stdin records, including blank records and a final nonempty record without a newline. Print `records=N\n` after the loop; empty input gives `records=0\n`. Exit 0 with empty stderr. |
| `pipeline.sh MODE` | Accept only `ok` or `fail`. Pipe producer stdout through `tr` to uppercase. Preserve original diagnostics on stderr. Enable `pipefail` and return the pipeline status, 0 or 7 for these modes. |
| `statuses.sh MODE` | Accept only `ok` or `fail`. Pipe producer stdout to `cat`, discarding the consumer's stdout. Immediately copy both `PIPESTATUS` elements. Print `producer=N consumer=N\n`, preserve original diagnostics on stderr, and exit 0 for either valid mode. |
| `template.sh` | Accept no arguments. Use a quoted here-document to print exactly the three lines below, each ending with a newline. Exit 0 with empty stderr. |

The literal output for `template.sh` is:

```text
home=$HOME
command=$(id)
path=C:\logs
```

Practice inputs are available in `/opt/flow-practice/records.txt`, `unterminated.txt`, and `empty.txt`. The first contains four records: `web api`, a blank record, `*.log`, and `path\here`. Validation uses additional inputs and isolated directories, including pre-existing output files, so passing only the visible examples is insufficient. It checks observable outputs, files, and statuses; it does not require one exact source implementation. Follow the requested techniques as part of the learning exercise.

## Scenario and Challenge

The scenario's `broken-export.sh` simulates a failed export that looks successful after passing through `tee`. Run it from your workspace, inspect both terminal output and `export.log`, and explain the status mismatch before designing the repair.

The independent challenge combines byte-preserving copying, separate audit logs, and merged-stream append behavior. `mirror.sh` copies stdin unchanged, `audit.sh` separates data from diagnostics while retaining failure, and `combined.sh` appends transformed merged output. Read the challenge contracts for exact arguments and files. There are no step-by-step solutions.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Input file suddenly empty | Did `>` open the same file you were about to read? |
| Diagnostic missing from saved log | Was stderr connected to the pipe or only stdout? |
| Error still appears on terminal | Did you duplicate stderr before redirecting stdout? |
| Pipeline reports success after failure | Is `pipefail` enabled, or did you inspect only the consumer? |
| Per-stage statuses appear as one zero | Did another command replace `PIPESTATUS` before you copied it? |
| Count stays zero | Did a pipeline put the loop in a subshell? |
| Last record disappears | Does the loop handle a final nonempty unterminated record? |
| Extra or missing newlines | Did a here-string add one or command substitution remove some? |
| Literal template unexpectedly expands | Is the here-document delimiter quoted? |
| Old output remains or is duplicated | Did you choose append where overwrite was required? |

## Recap and Next Lesson

Treat stream destinations, byte preservation, and exit status as separate parts of a script's interface. Redirect deliberately, keep diagnostics out of data unless merging is intentional, and inspect failures before accepting output as complete.

Next: **Finding Files & Processing Text** applies these connections to locating files and selecting, sorting, and summarizing their content. Dedicated `sed` and `awk` lessons follow.

## References

- [GNU Bash manual — redirections](https://www.gnu.org/software/bash/manual/html_node/Redirections.html)
- [GNU Bash manual — pipelines](https://www.gnu.org/software/bash/manual/html_node/Pipelines.html)
- [GNU Bash manual — process substitution](https://www.gnu.org/software/bash/manual/html_node/Process-Substitution.html)
- [GNU Coreutils manual — tee](https://www.gnu.org/software/coreutils/manual/html_node/tee-invocation.html)
