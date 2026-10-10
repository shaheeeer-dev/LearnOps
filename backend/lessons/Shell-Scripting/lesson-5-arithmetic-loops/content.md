## Learning Objectives

- Calculate with Bash integer arithmetic and distinguish values from command status.
- Validate numeric input, reject division by zero, and bound work before looping.
- Iterate over arguments without splitting spaces or losing empty values.
- Choose between list `for`, arithmetic `for`, `while`, and `until` loops.
- Read complete and unterminated text records without losing whitespace.
- Use counters, accumulators, `break`, `continue`, and nested loops deliberately.
- Keep retries finite and understand where loop variables remain available.

## From One Decision to Repeated Work

Lesson 4 introduced decisions. Loops repeat a body of commands while a rule permits more work: for each argument, for a fixed number of attempts, or until input ends. Arithmetic tracks counts, totals, and limits.

Before writing a loop, identify its starting state, the condition that permits another iteration, how it makes progress, and when it stops. Also decide what zero items should mean. These choices prevent skipped records, extra iterations, and scripts that never finish.

This lesson uses small, bounded integers. Functions and reusable script organization come next; arrays and more advanced pattern processing follow later.

## Integer Arithmetic

```bash
packages=17
batch_size=4
full_batches=$((packages / batch_size))
remaining=$((packages % batch_size))
printf 'Full batches: %s\nRemaining: %s\n' "$full_batches" "$remaining"
```

Bash calculates four full batches with one package remaining. Its arithmetic is integer arithmetic: division truncates toward zero, not to the nearest integer. `5 / 2` is `2`, and `-5 / 2` is `-2`. Ordinary Bash arithmetic does not provide floating-point values.

| Operator | Meaning |
| --- | --- |
| `+`, `-`, `*` | Addition, subtraction, multiplication |
| `/`, `%` | Integer division and remainder |
| `**` | Exponentiation |
| `=`, `+=`, `-=` | Assignment and updating a stored value |
| `++`, `--` | Increment and decrement |
| `<`, `<=`, `>`, `>=`, `==`, `!=` | Numeric comparisons inside arithmetic expressions |

Multiplication, division, and remainder bind more tightly than addition and subtraction. Parentheses make intended grouping explicit: `$(((2 + 3) * 4))` produces `20`. Bash also has bitwise operators, but they are unnecessary for these tasks.

In an arithmetic expression, a variable name can be used without `$`. Outside arithmetic syntax, normal expansion still applies: `printf '%s\n' "$remaining"` prints its value, while `printf '%s\n' remaining` prints its name.

### Arithmetic expansion versus arithmetic commands

`$((expression))` substitutes the resulting number into a command or assignment. `((expression))` is a command: it prints nothing and returns status zero when the expression is nonzero, or status one when the expression is zero.

```bash
count=0
((count++))
printf 'Status: %s\n' "$?"
printf 'Count: %s\n' "$count"
```

The increment changes `count` to `1`, but postfix `count++` evaluates to the old value, zero, so the arithmetic command returns status `1`. This is not a failed increment. Prefix `++count` evaluates to the updated value. Neither form is an unconditional-success command for every starting value.

Avoid assuming arithmetic updates and exit statuses mean the same thing. In particular, adding `set -e` without understanding this distinction can make a script stop unexpectedly. For a simple update, `count=$((count + 1))` is often easier to reason about. Detailed error-handling policy comes in a later lesson.

## Validate and Bound Numeric Input

Do not evaluate arbitrary input as arithmetic. Bash can interpret variable values as expressions, and an unset or empty arithmetic variable can behave like zero. A leading zero can select octal notation: `08` is not a valid octal number.

Use Lesson 4's checks before calculating. For example, this contract accepts canonical decimal integers from 0 through 49:

```bash
value=${1-}
if [[ ! "$value" =~ ^(0|[1-9]|[1-4][0-9])$ ]]; then
    printf '%s\n' 'Expected an integer from 0 to 49' >&2
    exit 2
fi
```

Canonical decimal here means digits without a sign, whitespace, or leading zeros, except the single value `0`. Reject fractions, expressions such as `3+4`, and excessive magnitudes rather than trying to repair them silently.

If an interface deliberately accepts leading-zero decimal input, `10#` can specify decimal after the text is validated. It does not make unchecked text safe. For this lesson's exercises, reject leading zeros instead.

Check a divisor before dividing or taking a remainder. Also bound the number of iterations. Bash uses fixed-width integers and does not reliably report overflow as an error; do not use unchecked, arbitrarily large inputs for counts or totals.

## List for Loops

```bash
for environment in development staging production; do
    printf 'Inspecting %s\n' "$environment"
done
```

The body runs once per expanded word. `do` begins it and `done` ends it. The variable receives one item at a time.

For a script's arguments, use `for item in "$@"; do ...; done`. Each argument remains one item, including an empty string or a name with spaces. With zero arguments, the body runs zero times. `for item; do ...; done` is shorthand for the same argument iteration.

Do not use `for line in $(cat file)` to read lines. That splits command output into words and may expand wildcard characters. Use a line-reading loop instead. Similarly, parsing `ls` output is not a reliable way to iterate over filenames.

A glob such as `*.txt` can supply filenames directly, but when no file matches, ordinary Bash leaves the pattern literal by default. Do not mistake that literal for a discovered file. Arrays, glob options, and more detailed filename handling come later.

## Arithmetic for Loops

```bash
limit=3
for ((step=0; step<limit; step++)); do
    printf 'Step %s\n' "$step"
done
```

This prints steps `0`, `1`, and `2`. The three parts initialize a value once, test before each iteration, and update after each completed body. A nonzero arithmetic condition permits another iteration. Changing `<` to `<=` would include step `3`.

Use this form for numeric ranges decided at runtime. `{1..$limit}` is not a variable range: brace expansion occurs before variable expansion. Fixed brace ranges can be useful for fixed examples, but they do not replace a runtime loop.

For every range, decide whether the endpoints are inclusive. Test the smallest accepted input, zero when allowed, and the upper boundary.

## while and until

A `while` loop continues while its condition command succeeds. An `until` loop continues while its condition command fails. Both test before the body and may run zero times.

```bash
remaining=3
while ((remaining > 0)); do
    printf 'Work remaining: %s\n' "$remaining"
    remaining=$((remaining - 1))
done
```

The update must move the state toward termination. A `continue` that bypasses that update can accidentally create an infinite loop.

`until command; do ...; done` expresses “keep trying while the command fails.” It does not impose a retry limit. Give retries an explicit maximum, decide whether an initial call counts as attempt one, and stop immediately after success. In real automation, a delay or backoff usually belongs between attempts; retrying instantly forever can overwhelm a service.

The lesson's probe is local and deterministic, so exercises do not need network requests or delays. Their attempt limits are still mandatory.

## Reading Records Until EOF

```bash
records=0
while IFS= read -r entry || [[ -n "$entry" ]]; do
    records=$((records + 1))
done < records.txt
printf 'Records: %s\n' "$records"
```

`IFS=` preserves leading and trailing whitespace, and `-r` preserves backslashes. `read` removes the delimiter newline. It returns failure when EOF arrives before a newline, even if it captured a nonempty final fragment. The extra nonempty check processes that last fragment once.

This contract differs deliberately from Lesson 3's complete-line-only readers. Here a final unterminated nonempty fragment counts as a record. An empty file contains zero records; one newline contains one empty record. A trailing delimiter does not create an extra phantom record.

Redirecting a file into the loop keeps the loop in the current shell. In a typical Bash configuration, `producer | while ...` runs the loop in a pipeline subshell, so assignments made there do not update the parent's variables. Do not rely on a count surviving that arrangement. Pipeline behavior and alternatives get a fuller treatment in the data-flow lesson.

When a loop should read stdin, leave off the file redirection. A command inside the body can also read from that same stdin and consume records unexpectedly, so think about every command's input source.

## break, continue, and Nested Loops

`break` exits the nearest loop. `continue` skips the rest of the current iteration and proceeds to the next one. In an arithmetic `for`, the update expression still runs after `continue`; in a `while`, any update written later in the body is skipped.

```bash
for item in "$@"; do
    [[ "$item" == 'end' ]] && break
    [[ -z "$item" ]] && continue
    printf '%s\n' "$item"
done
```

This example stops at a sentinel and skips empty arguments. It does not reject values consisting of spaces. The order of tests is part of the contract.

Nested loops repeat an inner sequence for every outer item. Keep counters separate and reset the inner counter at the start of each outer iteration. A three-by-four traversal performs twelve body executions, so work can grow quickly even when each limit looks small.

`break 2` and `continue 2` affect two enclosing loop levels. Use them only when the number of levels and intended control flow are clear; an ordinary `break` affects only the innermost loop.

## Independent Practice

Create scripts in `~/workspace`, using ordinary executable files with `#!/bin/bash` and LF endings. Implement the requirements yourself without a guided solution. Use Bash arithmetic and loops; do not outsource the exercises to Python, `awk`, or `seq`. Do not prompt, modify files, change directories, or launch background work.

Every requested output line ends in a newline. Successful tasks exit 0 with empty stderr. Invalid numeric input or argument count must produce no stdout, print exactly `invalid input` to stderr, and exit 2. Validate all numeric inputs before producing output. All numeric inputs use canonical decimal notation as defined above.

| Script | Required behavior |
| --- | --- |
| `calculate.sh` | Exactly two numbers, numerator 0–99 and divisor 1–99. Print three lines containing their sum, integer quotient, and remainder, in that order. |
| `enumerate.sh` | Accept any arguments. For each, print `index=<value>` with a one-based index, preserving the argument exactly inside angle brackets. Example output form: `1=<sample>`. Zero arguments produces no output. |
| `total.sh` | Exactly one number N from 0–20. Sum the integers from 1 through N and print the total. N=0 gives `0`. Practice an arithmetic `for` loop. |
| `countdown.sh` | Exactly one number N from 0–10. Print each number from N down through 0, then `done`. Practice a `while` loop. |
| `records.sh` | Accept no arguments. Read stdin and print the record count, including blank lines and a nonempty final fragment without a newline. Preserve record boundaries rather than splitting into words. |
| `retry.sh` | Exactly two numbers: attempt limit 1–5 and readiness threshold 1–6. Start at attempt 1, print `attempt=N` before calling `/opt/loop-practice/probe.sh N THRESHOLD`, and stop at the first success. Then print `ready` and exit 0. If the limit is exhausted, print only the attempt lines on stdout, `exhausted` on stderr, and exit 1. Never probe beyond the limit. |

The supplied probe prints nothing and succeeds when its attempt number is at least its threshold. Use its exit status; an `until` loop or an explicitly bounded `while` loop can express the retry contract. Fixture files in `/opt/loop-practice` contain blank lines, spaces, backslashes, and an unterminated record for manual testing.

Validation checks behavior across varied cases, including output, errors, and status. It does not require one exact spelling of a valid Bash solution. A valid zero result must still produce exit status 0.

## Independent Challenge

Combine the concepts in three scripts: total a list of numeric arguments without leaking partial output on invalid input; process records while skipping blank lines and stopping at a sentinel; and generate a small multiplication grid with nested loops. Follow the challenge's exact bounds, traversal order, and stream requirements.

## Troubleshooting and Review

| Symptom | Check |
| --- | --- |
| The first increment looks like a failure | Postfix arithmetic expression value versus command exit status |
| A loop runs once too many | `<` versus `<=`, starting value, and update position |
| The last text record disappears | Whether EOF with an unterminated fragment is handled |
| A total becomes zero after a loop | Whether the loop ran in a pipeline subshell |
| A skipped item causes an infinite loop | Whether `continue` bypassed the state update |
| Spaces or wildcard characters change | Whether iteration uses quoted arguments or a line reader |
| Division returns no fractional part | Bash arithmetic is integer arithmetic |
| Retrying never stops | Missing maximum attempts or progress toward the limit |

Explain the behavior for zero items, one item, a boundary value, invalid input, and a final line without a newline before considering a loop complete.

Next: **Functions & Script Organization** — turn repeated logic into reusable, understandable pieces.

## Further Reading

- [GNU Bash manual — shell arithmetic](https://www.gnu.org/software/bash/manual/html_node/Shell-Arithmetic.html)
- [GNU Bash manual — looping constructs](https://www.gnu.org/software/bash/manual/html_node/Looping-Constructs.html)
- [GNU Bash manual — pipelines](https://www.gnu.org/software/bash/manual/html_node/Pipelines.html)
