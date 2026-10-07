## Learning Objectives

- Assign, inspect, replace, and unset Bash variables.
- Distinguish shell variables from exported environment variables.
- Choose single quotes, double quotes, or escaping deliberately.
- Preserve spaces, empty values, and literal wildcard characters.
- Use parameter expansion for clear names and sensible defaults.
- Capture command output and explain the main expansion stages.

## From Fixed Text to Reusable Scripts

Lesson 1 used fixed messages. A useful script often needs the same behavior with different values: a service name, a deployment location, or a release label. Variables separate those values from the commands that use them.

This lesson focuses on values and how Bash expands them. Reading interactive input and positional arguments comes next. Conditions, loops, arithmetic, arrays, and advanced string manipulation have their own later lessons.

The examples below explain concepts. The practice and challenge provide requirements only; you decide how to implement and test them.

## Assignment and Names

```bash
component='billing worker'
release_tag=v2
printf '%s\n' "$component" "$release_tag"
```

An assignment has no spaces around `=`. Its left side is a name, not a dollar-prefixed expression. `component = worker` attempts to run a command named `component`; it does not assign a value.

Names can contain letters, digits, and underscores, but cannot start with a digit. Names are case-sensitive: `component` and `COMPONENT` are different variables. Use descriptive lowercase names for script-owned values; uppercase names are conventional for environment settings. Avoid overwriting names such as `PATH`, `HOME`, or `IFS` accidentally.

```bash
release_tag=v3                  # Replace the value
printf '%s\n' "${release_tag}_ready"
```

Braces mark where the name ends. `$release_tag_ready` refers to a different variable. Braces alone do not protect a value from splitting; the surrounding double quotes do that.

Ordinary Bash variables hold strings. Assigning `attempts=4+1` stores the text `4+1`; it does not calculate five. Bash variables cannot hold a NUL byte, so they are not suitable containers for arbitrary binary data.

## Unset, Empty, and Read-only Values

```bash
unset optional_note
optional_note=''
```

The first command removes the variable. The second creates a variable whose value is an empty string. These states can mean different things: a missing configuration setting might need a default, while an explicitly empty setting might mean “disabled.”

In an ordinary Bash shell without `set -u`, expanding either as `"$optional_note"` yields an empty string. With `set -u`, expanding an unset variable can fail. Later error-handling lessons cover that option; do not depend on it being enabled here.

```bash
readonly config_version='1'
printf '%s\n' "$config_version"
```

`readonly` prevents reassignment and unsetting in that shell. Use it for values that should stay fixed during execution, not as encryption or protection from someone who can edit the script. Experiment inside a script or disposable shell because you cannot simply undo a read-only declaration there.

## Shell Variables and the Environment

A shell variable belongs to the shell process that holds it. External programs receive an environment: a set of exported names and values copied from their parent.

For a name that was not already exported:

```bash
unset DEMO_ZONE
DEMO_ZONE='west'
bash -c 'printf "<%s>\n" "$DEMO_ZONE"'
export DEMO_ZONE
bash -c 'printf "<%s>\n" "$DEMO_ZONE"'
```

The child prints `<>` before export and `<west>` afterward. `bash -c` runs the quoted command text in another Bash process. Single quotes keep the parent from expanding `$DEMO_ZONE`; the child expands it instead.

`export DEMO_ZONE` keeps the value and marks it for inheritance. `export -n DEMO_ZONE` removes the export attribute without removing the shell variable. A child receives a copy: changing its copy does not update its parent. Variables already inherited from the environment normally retain their export attribute when reassigned.

For an external command or script, a prefix assignment supplies a value for that invocation:

```bash
DEMO_ZONE='east' bash -c 'printf "%s\n" "$DEMO_ZONE"'
```

It does not replace the parent's existing `DEMO_ZONE`. This pattern is useful for testing the practice scripts with different inputs. Environment variables are not a secret store; avoid displaying credentials while inspecting them.

## Three Ways to Quote

| Form | Behavior | Example |
| --- | --- | --- |
| Single quotes | Preserve literal text; do not expand `$name` or command substitutions | `'$component'` |
| Double quotes | Expand variables and command substitutions while preserving the resulting value as one argument | `"$component"` |
| Backslash | Removes special treatment from the following character where applicable | `\$component` |

```bash
component='billing worker'
printf '%s\n' '$component'
printf '%s\n' "$component"
printf '%s\n' "Cost is \$5"
```

These print the literal `$component`, then `billing worker`, then `Cost is $5`.

A single quote cannot appear inside a single-quoted section, even with a backslash. Use double quotes for simple text such as `"it's ready"`. Inside double quotes, backslash only has special escaping behavior before certain characters, including `$`, backtick, `"`, backslash, and newline; it is not a universal escape there.

Bash also supports ANSI-C quoting, such as `$'first\nsecond'`, which interprets selected backslash escapes. Prefer the familiar `printf` format for basic output until that distinction is useful.

## Why Unquoted Values Break

After variable expansion, unquoted results can undergo word splitting and then filename expansion.

```bash
label='nightly backup'
printf '<%s>\n' $label
printf '<%s>\n' "$label"
```

The first command receives two value arguments and prints two bracketed lines. The second receives one and prints `<nightly backup>`. With the normal `IFS` setting, spaces, tabs, and newlines act as word separators during splitting.

An unquoted `*` can then turn into matching filenames. The same script may appear correct in an empty directory and fail in a directory containing files.

```bash
pattern='*.log'
printf '%s\n' "$pattern"
```

This prints literal `*.log`. Removing the quotes may print matching filenames instead. Quoting a value preserves the value; it does not check that the value is appropriate for the receiving command.

Quoting also preserves an empty argument. Unquoted empty expansions can disappear entirely. A reliable default is to double-quote variable and command substitutions when passing them as command arguments.

Always give `printf` a fixed format:

```bash
message='Progress 50%'
printf '%s\n' "$message"
```

Using the value itself as the format, as in `printf "$message"`, makes any percent directives part of the format language. Quoting alone does not prevent that problem.

## Defaults with Parameter Expansion

| Expansion | If unset | If set but empty | If nonempty |
| --- | --- | --- | --- |
| `${name:-fallback}` | Use fallback | Use fallback | Use value |
| `${name-fallback}` | Use fallback | Use empty value | Use value |
| `${name:=fallback}` | Assign and use fallback | Assign and use fallback | Use value |
| `${name:+replacement}` | Use empty string | Use empty string | Use replacement |

The colon makes these operators consider both unset and empty values. `:-` substitutes a value without assigning it. `:=` also changes the variable, which can be an unexpected side effect if you only wanted to display a default.

```bash
unset color
printf '%s\n' "${color:-blue}"
color=''
printf '<%s>\n' "${color-blue}"
printf '<%s>\n' "${color:-blue}"
```

These print `blue`, `<>`, and `<blue>`. You can also use `${name:?message}` to report a missing or empty required value; in a noninteractive Bash shell it exits with an error. Use required-value checks deliberately rather than hiding missing configuration with a misleading default.

Keep these expansions quoted when used as arguments. Advanced substring, replacement, and pattern-removal forms belong in the later strings lesson.

## Capturing Command Output

```bash
machine_name=$(uname -n)
printf 'Machine: %s\n' "$machine_name"
```

`$(...)` runs a command in a subshell environment and substitutes its standard output. It removes trailing newline characters but preserves embedded newlines. Standard error is not captured by this form, and a command's output is not its exit status.

A simple assignment does not split the substituted value into multiple assignments. Quote the variable when using it afterward, or quote a substitution passed directly as an argument:

```bash
printf 'Directory: %s\n' "$(pwd)"
```

Changes made inside the substitution do not alter the parent shell's directory or variables. Use this mechanism for small textual results; do not treat it as a way to preserve arbitrary file bytes.

## The Expansion Order You Need Now

Bash processes command text in stages. For ordinary command words, the main order is brace expansion; tilde, parameter, arithmetic, and command-substitution expansion; word splitting; filename expansion; and quote removal. Assignments and quoted words have special rules, which is why an assignment can preserve spaces that an unquoted command argument does not.

- **Tilde:** unquoted `~` can refer to your home directory. `"~/notes"` contains a literal tilde; `"$HOME/notes"` expands the home path while keeping it one argument.
- **Braces:** `printf '%s\n' item{A,B}` generates two words before variable expansion. Braces in `${name}` instead belong to parameter expansion. A variable containing `{A,B}` is not automatically reprocessed as brace syntax.
- **Arithmetic:** `$((...))` evaluates an arithmetic expression. It is different from `$(...)`, which runs a command. Arithmetic gets a full treatment with loops.
- **Quote removal:** syntactic quotes disappear after doing their job. Quote characters stored inside a variable are data; they do not retroactively quote an unquoted expansion.

Bash does not normally reparse expanded variable text as shell operators or new command-substitution syntax. Avoid using `eval` to force that behavior; it turns data into code and is unnecessary for these exercises.

## Independent Practice

Use the standard lab to create five scripts from the requirements in its task list. There are no solution scripts or command-by-command walkthroughs. All scripts must start with `#!/bin/bash`, use Unix line endings, be executable by `learner`, exit zero, and print only the required lines with a final newline.

Inputs arrive through the environment. Preserve spaces, repeated spaces, empty strings, percent signs, and literal wildcard characters. The validator varies the inputs and working directory; printing one memorized example is insufficient. Do not prompt, source other submissions, change directories, or modify files from these scripts.

| Script | Required behavior |
| --- | --- |
| `label.sh` | Read `SERVICE` and print its value followed immediately by `_ready` as one line |
| `quote.sh` | Print literal `$SERVICE` on the first line and the value of `SERVICE` on the second |
| `region.sh` | Print `REGION`, using `local` when it is unset or empty |
| `release.sh` | Set and export `RELEASE_LABEL` from `RELEASE_INPUT`, then execute `/opt/shell-practice/show-release.sh`; print only that child's output |
| `location.sh` | Capture the current directory with command substitution and print it followed by `/reports archive` as one line |

The supplied child script prints `RELEASE_LABEL` in the form `release=<value>`. Read it to understand the interface, but do not modify it. Validation runs protected copies of your scripts as the ordinary learner user with bounded execution time.

## Diagnose Before Editing

| Unexpected behavior | Likely cause |
| --- | --- |
| Command not found around an assignment | Spaces around `=` or a `$` on the left |
| An intended suffix makes the value disappear | Bash read a longer variable name; delimit it with braces |
| A label becomes several lines | An unquoted value became multiple `printf` arguments |
| Filenames appear instead of `*` | Unquoted expansion triggered filename matching |
| A child sees an empty variable | The name was not exported, or it was expanded by the wrong shell |
| An empty setting does not use the default | `-` was used where `:-` was intended |
| A home path begins with a literal `~` | The tilde was inside quotes |
| Captured output loses its final blank lines | Command substitution removes trailing newlines |

## Independent Challenge

Build a small release-report script set in a fresh lab. The task list specifies input names, default behavior, literal text, and an exported child setting. Apply the same ideas to different values and filenames without a walkthrough. Test missing, empty, and space-containing inputs yourself before validating.

## Review Questions

Can you explain why braces and double quotes solve different problems? Why can an empty variable differ from an unset one? Why can a child read an exported value but not update its parent's copy? Why might an unquoted script work in one directory and fail in another?

Next: **Input, Output & Script Arguments** — accept values from users and command-line callers and separate a script's data from its diagnostics.

## Further Reading

- [GNU Bash manual — quoting](https://www.gnu.org/software/bash/manual/html_node/Quoting.html)
- [GNU Bash manual — shell expansions](https://www.gnu.org/software/bash/manual/html_node/Shell-Expansions.html)
- [GNU Bash manual — parameter expansion](https://www.gnu.org/software/bash/manual/html_node/Shell-Parameter-Expansion.html)
- [GNU Bash manual — command substitution](https://www.gnu.org/software/bash/manual/html_node/Command-Substitution.html)
