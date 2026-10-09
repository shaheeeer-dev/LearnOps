## Learning Objectives

- Use command exit status to choose an `if`, `elif`, or `else` branch.
- Distinguish `test`, `[ ... ]`, and Bash's `[[ ... ]]`.
- Compare strings and validated integers without confusing their operators.
- Check file types and access permissions, including symbolic links.
- Combine conditions with `&&`, `||`, and `!` and understand short-circuiting.
- Use `case` for explicit choices and simple patterns.
- Reject invalid input with predictable output and exit status.

## Decisions Begin with Exit Status

A condition in Bash is a command or command list. Status zero means true for branching; nonzero means false. Bash does not decide from how convincing a printed message sounds.

```bash
if command -v tar > /dev/null; then
    printf '%s\n' 'Archive tool available'
else
    printf '%s\n' 'Archive tool missing' >&2
fi
```

`command -v` tests whether the command is available; redirecting its output keeps the branch's message separate. `/dev/null` discards the output. The `if` statement examines the exit status directly, without an intervening command that could overwrite `$?`.

The command after `if` does not need brackets. Use brackets when you need a comparison or file test, not as decoration around an arbitrary command.

## if, elif, else, and fi

```bash
color=${1-}
if [[ "$color" == 'green' ]]; then
    printf '%s\n' 'Continue'
elif [[ "$color" == 'amber' ]]; then
    printf '%s\n' 'Check before proceeding'
else
    printf '%s\n' 'Stop'
fi
```

Bash evaluates branches in order and runs the first matching branch. Later conditions are skipped. An `else` catches anything not already matched, including missing, empty, and unexpected input in this example.

`then` begins the selected commands, `elif` adds another condition, and `fi` closes the statement. A semicolon separates the condition from `then` when they share a line. You can instead put `then` on its own line. Keep indentation consistent; indentation helps readers but does not determine Bash's blocks.

Use explicit `exit` values when your script has a success/failure contract. An `if` statement's own status is not a substitute for that contract: if no condition matches and there is no `else`, the statement can return zero despite doing nothing.

## Three Forms of Tests

| Form | What it is | Important rule |
| --- | --- | --- |
| `test expression` | A command, usually a shell builtin | Quote expanded values |
| `[ expression ]` | A command equivalent to `test`, with a required closing argument | Spaces around brackets are required |
| `[[ expression ]]` | A Bash conditional construct | Offers logical operators, patterns, and regex matching |

```bash
[ "$color" = 'green' ]
[[ "$color" == 'green' ]]
```

These commands test a value; by themselves they do not print a message. `["$color" = green]` is not valid bracket syntax because the shell sees different command words. With `[ ... ]`, an unquoted value can disappear or split into extra arguments. With `[[ ... ]]`, ordinary expansions do not undergo word splitting or filename expansion, but quoting still matters for pattern and regex matching.

This course uses Bash deliberately. Do not assume `[[ ... ]]` works when a script is run with `sh`.

## Strings and Literal Matches

| Expression | Meaning |
| --- | --- |
| `[[ -z "$value" ]]` | Value is an empty string |
| `[[ -n "$value" ]]` | Value is nonempty |
| `[[ "$left" == "$right" ]]` | Values match literally |
| `[[ "$left" != "$right" ]]` | Values differ literally |
| `[[ "$name" == *.txt ]]` | Value matches a shell pattern |

A string containing only spaces is still nonempty. Missing and empty arguments are separate concepts: `$#` tells you whether an argument was supplied, while `-z` tests the resulting string.

The right-hand side of `==` inside `[[ ... ]]` is a pattern unless quoted. Use `"$expected"` for exact equality when the expected value comes from data. Leaving it unquoted could make `*` or `?` inside that value act as a pattern. Quoting `"*.txt"` asks for literal characters rather than a suffix match.

String ordering is not numeric comparison. For example, comparing the strings `12` and `3` lexically is different from comparing the integers twelve and three. Do not use `<` or `>` when you mean numeric order. With `[ ... ]`, unescaped `<` and `>` can also be parsed as redirection by the shell.

## Validate Before Comparing Numbers

Numeric operators include `-eq`, `-ne`, `-lt`, `-le`, `-gt`, and `-ge`. Use them only after deciding what numeric input your interface accepts.

```bash
quantity=${1-}
if [[ ! "$quantity" =~ ^(0|[1-9][0-9]?)$ ]]; then
    printf '%s\n' 'Expected an integer from 0 to 99' >&2
    exit 2
fi

if [[ "$quantity" -ge 50 ]]; then
    printf '%s\n' 'Large batch'
else
    printf '%s\n' 'Small batch'
fi
```

`=~` matches a Bash extended regular expression. `^` and `$` anchor the match to the entire value, `[0-9]` matches a digit, `?` makes the preceding element optional, and `|` separates alternatives. Do not quote the entire regex here: quoting would make the quoted portion literal. This small, bounded numeric check is enough for this lesson; broader pattern processing belongs later.

The example deliberately rejects signs, fractions, whitespace, leading zeros, expressions such as `2+3`, and oversized numbers. That keeps comparison predictable. Bash arithmetic can interpret leading-zero numbers as octal and can interpret values as expressions. Do not feed unvalidated input into arithmetic or assume that text looking vaguely numeric is safe. The next lesson covers arithmetic and loops in detail.

## File Tests

| Test | Meaning |
| --- | --- |
| `-e "$path"` | Target exists |
| `-f "$path"` | Target is a regular file |
| `-d "$path"` | Target is a directory |
| `-L "$path"` | Path is a symbolic link, including a broken link |
| `-s "$path"` | Target has nonzero size |
| `-r "$path"` | Target is readable for the current process |
| `-w "$path"` | Target is writable for the current process |
| `-x "$path"` | Target is executable or, for directories, searchable |

Most file tests follow symbolic links. A broken link can satisfy `-L` while failing `-e`. Test `-L` first when your classification must identify links separately from their targets.

```bash
if [[ -f "$path" && -r "$path" ]]; then
    printf '%s\n' 'Readable regular file'
fi
```

A directory may be readable without being an appropriate input file, so testing only `-r` is not always enough. Tests reflect the current user's permissions; running everything as root can conceal mistakes.

A successful check describes the state at that moment. A file can change before a later command opens it, so still handle the actual operation's failure. Do not parse `ls` output to infer a file type or permission when a direct test expresses the question.

## Combining Conditions

Inside `[[ ... ]]`, `&&` means both conditions must be true, `||` means either may be true, and `!` negates a condition. Parentheses make intended grouping explicit:

```bash
if [[ ( "$color" == 'green' || "$color" == 'amber' ) && -r "$path" ]]; then
    printf '%s\n' 'Input can be reviewed'
fi
```

These operators short-circuit: the right side is skipped when the left side already determines the result. Outside brackets they connect commands:

```bash
mkdir -p -- "$directory" && printf '%s\n' 'Directory ready'
```

Avoid treating `first && second || third` as a general replacement for `if/else`. If `first` succeeds but `second` fails, `third` runs too. Outside `[[ ... ]]`, `&&` and `||` have equal precedence and are evaluated left to right. Prefer explicit branches for multi-step decisions, and avoid the ambiguous `-a` and `-o` operators of `test`.

`if ! command; then ...` is useful for failure handling. Inside that branch, however, `$?` reflects the negated condition, not the command's original nonzero code. When distinct failure codes matter, preserve the status deliberately or use an ordinary `if command; then ... else ... fi` and capture it immediately in `else`.

## case for Choices and Patterns

```bash
case "${1-}" in
    yes|y)
        printf '%s\n' 'Confirmed'
        ;;
    no|n)
        printf '%s\n' 'Declined'
        ;;
    *)
        printf '%s\n' 'Unrecognized response' >&2
        exit 2
        ;;
esac
```

`case` compares one value against patterns in order. `|` lists alternatives, `;;` ends the chosen branch, and `*)` is a catch-all pattern, not a special mandatory keyword. Matching is case-sensitive by default: `YES` does not match `yes`.

These are shell patterns, not regular expressions. A suffix pattern such as `*.csv` is appropriate in `case`; regex anchors such as `^` are not the equivalent syntax. Prefer `case` for a small action vocabulary or filename categories, and `if` for conditions involving several values or commands.

## Independent Practice

Create the five scripts in `~/workspace` from the task requirements. Use ordinary executable files, `#!/bin/bash`, and LF endings. There are no solution scripts or guided walkthroughs. Print exact requested text with a final newline, use stdout for results and stderr for errors, and return the specified status. Do not prompt, change fixtures, or start background work.

| Script | Contract |
| --- | --- |
| `name.sh` | Exactly one nonempty argument: stdout `accepted`, exit 0. Otherwise stderr `invalid name`, exit 2. A spaces-only value is nonempty. |
| `path.sh` | Exactly one path: print `link`, `directory`, `file`, `missing`, or `other`, in that priority, exit 0. A broken link is `link`; a FIFO is `other`. Wrong argument count: stderr `invalid arguments`, exit 2. |
| `action.sh` | Exactly one action: `start` prints `starting`, `stop` prints `stopping`, `status` prints `checking`, exit 0. Any other input or wrong count: stderr `invalid action`, exit 2. Match literally and case-sensitively. |
| `level.sh` | Exactly one canonical decimal integer from 0 to 100: print `low` below 70, `warning` from 70 through 89, or `high` from 90 through 100, exit 0. Otherwise stderr `invalid level`, exit 2. Reject leading zeros except `0`, signs, spaces, expressions, and fractions. |
| `health.sh` | Exactly one argument: call `/opt/condition-practice/probe.sh` with it. If the probe succeeds, stdout `ready`, exit 0; for any nonzero probe result, stderr `unavailable`, exit 1. Wrong argument count: stderr `invalid arguments`, exit 2. |

In every branch, leave the other output stream empty. The supplied probe is silent: `ready` returns 0, `degraded` returns 1, and any other value returns 2. Use its actual status rather than printing a result without invoking it. Inspect the file fixtures in `/opt/condition-practice` to test your classifications.

## Independent Challenge

Apply these decisions to an access gate, a readable nonempty file check, and filename routing. Follow the challenge's exact rules, including argument counts, permission failures, case sensitivity, and default branches. Test rejected inputs as deliberately as accepted ones.

## Troubleshooting and Review

| Symptom | Check |
| --- | --- |
| A branch never runs | Whether the condition command returns zero, rather than what it prints |
| An exact comparison accepts `*` | Whether the right-hand value became a pattern |
| A broken link is called missing | Whether link detection occurs before target existence checks |
| A threshold boundary is wrong | Inclusive versus exclusive operators and branch order |
| Invalid text produces arithmetic errors | Whether input is validated before numeric comparison |
| Both success and fallback commands run | Whether an `&& ... || ...` chain hid a failure in the middle |
| Permission checks pass only as root | The identity under which the script is tested |

Explain why a blank string differs from a string of spaces, why file-check order matters, and why testing only the successful branch is insufficient.

Next: **Arithmetic & Loops** — calculate values and repeat work while preserving clear input and failure rules.

## Further Reading

- [GNU Bash manual — conditional constructs](https://www.gnu.org/software/bash/manual/html_node/Conditional-Constructs.html)
- [GNU Bash manual — conditional expressions](https://www.gnu.org/software/bash/manual/html_node/Bash-Conditional-Expressions.html)
- [GNU Bash manual — lists of commands](https://www.gnu.org/software/bash/manual/html_node/Lists.html)
