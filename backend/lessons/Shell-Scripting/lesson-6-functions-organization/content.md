## Learning Objectives

- Define and call Bash functions with clear input, output, and status contracts.
- Forward arguments without losing spaces, empty values, or wildcard characters.
- Use `local` variables and understand Bash's dynamic scope.
- Return data through stdout and success or failure through `return`.
- Distinguish executing a script from sourcing a reusable library.
- Resolve a sibling library relative to the script rather than the working directory.
- Separate a `main` entry point from reusable functions and test them independently.

## Why Functions Matter

A script becomes difficult to maintain when validation, calculations, formatting, and command dispatch are mixed together. A function gives one piece of behavior a name and an interface.

Useful functions answer a focused question or perform a focused operation. A name such as `is_readable_config` communicates more than `do_stuff`. Avoid dividing a script into many tiny functions that merely hide individual commands; extract meaningful responsibilities and repeated logic.

This lesson builds on arguments, conditions, and loops. Arrays, advanced string operations, and full option parsing remain in later lessons.

## Define Before Calling

```bash
print_heading() {
    printf '== %s ==\n' "$1"
}

print_heading 'Deployment checks'
```

The definition installs a function; it does not run its body. Bash must execute that definition before the first call. The braces delimit the body, and the parentheses in the definition do not declare named parameters.

Call functions like commands: `print_heading 'Deployment checks'`, not `print_heading('Deployment checks')`. `function name { ...; }` is another Bash syntax, but the `name() { ...; }` form is a simple consistent choice for this course.

Use `declare -F print_heading` to check whether a function is defined. `type print_heading` can show how Bash resolves the name. Choose names that do not accidentally hide important commands such as `cd`, `printf`, or `test`. `unset -f name` removes a function from the current shell.

## Function Arguments

Inside a function, `$1`, `$2`, `$#`, and `"$@"` describe the arguments passed to that function. `$0` still identifies the shell or script invocation; it does not become the function name. Bash provides `FUNCNAME` for function-call information, but you do not need it for these exercises.

```bash
show_items() {
    printf 'Received %s arguments\n' "$#"
    local item
    for item in "$@"; do
        printf '<%s>\n' "$item"
    done
}
```

Quoted `"$@"` preserves each value. A function's positional parameters are restored to the caller's parameters when it returns, so `shift` inside a function consumes its own argument list.

A function should validate the input its callers are allowed to supply. Document the expected argument count, whether empty values are meaningful, and the ranges of numeric values. A wrapper should pass arguments along rather than reconstructing them as an unquoted string.

## Local Variables and Shared State

Functions normally run in the current shell. An assignment without `local` can change a variable belonging to the caller.

```bash
status='waiting'

show_preview() {
    local status='preview'
    printf '%s\n' "$status"
}

show_preview
printf '%s\n' "$status"
```

This prints `preview` and then `waiting`. Without `local`, the second line would also be `preview`. Declare scratch variables explicitly; `local` is valid inside a function, not at the script's top level.

Bash uses dynamic scope: a local variable is visible to functions called from that function unless a deeper declaration shadows it. Local does not mean inaccessible to every other function. Prefer passing dependencies as arguments instead of relying on a helper discovering its caller's locals.

Changing directories, shell options, traps, or unrelated variables inside a function also affects the caller unless isolated. A function that only formats text should not silently change directory or enable `set -e`. Document unavoidable side effects.

Functions can be exported with Bash's `export -f` for child Bash processes, but that is not a general cross-language module system. An explicit library file is easier to reason about for this course.

## Return Status Is Not Returned Data

`return` stops a function and supplies a command status. It does not return a string or an arbitrary-sized calculation result.

```bash
is_nonempty() {
    [[ $# -eq 1 && -n "$1" ]]
}

if is_nonempty 'worker'; then
    printf '%s\n' 'Value supplied'
fi
```

This predicate prints nothing. Status zero means the condition holds; status one means it does not. Without an explicit `return`, a function uses the status of its last executed command. A trailing successful `printf` can accidentally hide a failed operation.

Use small, documented status codes. Bash statuses are limited to an eight-bit range; `return 300` does not deliver the number 300 to the caller. Use `return` within reusable functions. `exit` ends the entire shell process, including a caller that sourced the library.

For data, write to stdout:

```bash
make_title() {
    if [[ $# -ne 1 ]]; then
        printf '%s\n' 'Expected one title' >&2
        return 2
    fi
    printf 'Title: %s\n' "$1"
}
```

A caller can use `make_title` directly or capture its output with `$(make_title ...)`. Keep diagnostics on stderr so they do not contaminate the captured result. Command substitution removes trailing newlines and runs in a subshell environment, so state changes inside the called function do not update the parent.

### Declare first, capture second

```bash
show_title() {
    local title
    if title=$(make_title "$@"); then
        printf '%s\n' "$title"
    else
        return "$?"
    fi
}
```

The separate declaration matters. In `local title=$(make_title ...)`, the status can come from `local`, masking the failure you wanted to observe. Capture the original status immediately; another command overwrites `$?`. Avoid `if ! command` when you need its original failure code, because negation changes the condition's status.

## Libraries and Sourcing

A library is a shell file intended to be loaded into another shell:

```bash
source ./helpers.sh
# The equivalent spelling is: . ./helpers.sh
```

Sourcing executes the file in the current shell. It is not a sandbox and does not automatically make the file safe. Read and trust the file before sourcing it. Do not select a library from untrusted input or search arbitrary directories for it.

A reusable library should usually define functions without printing messages, starting work, changing the current directory, or exiting the caller. A readable library does not need execute permission because Bash reads it as input. An executable entry-point script does need execute permission for direct execution.

Executing `bash helpers.sh` runs a separate process. Function definitions created there do not appear in the parent. That distinction is why a wrapper sources its library rather than executing it.

## Find a Library Next to the Script

`source ./helpers.sh` uses the caller's current directory. It can work during development and fail when the same script is launched elsewhere.

For a normal script file invoked by path, Bash can identify its own source file through `${BASH_SOURCE[0]}`. This is Bash's built-in source-path array; `[0]` selects the current source file. General array handling comes in the next lesson.

```bash
main() {
    local script_dir
    script_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P) || return 1
    source "$script_dir/helpers.sh" || return 1
    # Validate arguments and invoke the functions needed for this operation.
}
```

The directory change occurs inside command substitution, so it does not move the caller's shell. Quote paths because directories can contain spaces. This pattern locates a sibling of the invoked script; it does not resolve an arbitrary chain of symlinks to find a different underlying script location. The exercises use ordinary files, not symlinked entry points.

Handle a failed library load before calling its functions. Do not put an unconditional success message after a failed `source` and then continue with missing definitions.

## An Explicit Entry Point

Organize a small project like this:

```text
project/
  helpers.sh     reusable definitions
  tool.sh        main function and direct-execution guard
```

Keep the definition of `main` above its call:

```bash
if [[ "${BASH_SOURCE[0]}" == "$0" ]]; then
    main "$@"
fi
```

For an ordinary directly executed script, the source path and `$0` identify that script, so the guard runs `main`. When sourced from another shell, the guard avoids automatically launching the command. Leave `main`'s status as the script's final status, or preserve it explicitly if other commands must follow.

A useful layout is: shebang and contract comment, helper definitions, `main`, then the guard. `main` validates command-level arguments, selects an operation, and returns the operation's status. Helpers own their narrower validation and behavior. Avoid hidden dependencies on the caller's working directory, unrelated global variables, or interactive terminal state.

Repeatedly sourcing a file can redefine its functions. Keep initialization deliberate; add a source guard only when you understand what work must happen once and how the guard changes state. Recursion is possible, but bounded loops are clearer for the work in these exercises.

## Test Functions Independently

Test each function before connecting the application. Cover correct input, missing and extra arguments, empty strings, values with spaces or wildcards, and numeric boundaries. Verify stdout, stderr, and status separately.

For a reusable library, also test that sourcing it is quiet and does not terminate the caller. Call functions more than once to catch accidental shared state. Give the caller a variable with the same name as a function's scratch variable and confirm it remains unchanged.

Then run the entry point from another directory, including one whose name contains spaces. Source it from a separate test shell to confirm that it defines `main` without launching the application. Never source untrusted submissions in a privileged shell; LearnOps checks protected copies in a separate learner process.

## Independent Practice

Create `functions.sh` and executable `app.sh` in `~/workspace`. Both must be ordinary readable files with `#!/bin/bash` as the first line and LF endings. The library may remain non-executable. Use Bash functions and the concepts from earlier lessons; no guided solutions are provided.

Sourcing either file must produce no output, return success, leave the caller running, and preserve its current directory and its `label` variable. The library must define functions without calling them. Function calls must also preserve the caller's directory and `label`. Do not prompt, create files, start background work, or change shell options.

| Task | Required function or script |
| --- | --- |
| 1 | In `functions.sh`, define `greet_name`: exactly one nonempty argument prints `Hello, VALUE!` and returns 0. Missing, empty, or extra arguments produce stderr `invalid name` and return 2. |
| 2 | Define `is_port`: exactly one canonical decimal integer from 1 through 65535 returns 0; all other input returns 1. Print nothing on either stream. Reject leading zeros, signs, spaces, expressions, and oversized values before arithmetic. |
| 3 | Define `sum_values`: accept any number of canonical decimal integers from 0 through 99, print their total and return 0, including `0` for no arguments. Any invalid value produces stderr `invalid number`, no stdout, and return 2. |
| 4 | Define `render_tag`: exactly one argument, including an empty string, prints its value followed by `_tag` and returns 0. Use a local scratch variable named `label` without changing the caller's `label`. Wrong argument count produces stderr `invalid arguments` and return 2. |
| 5 | Create `app.sh` with a `main` function and a direct-execution guard. Load sibling `functions.sh` from the script directory inside `main`. Dispatch `greet`, `port`, `sum`, and `tag` to the corresponding functions, passing remaining arguments unchanged and preserving their outputs and statuses. Missing or unknown command produces stderr `usage error` and return 2. Sourcing `app.sh` must only define its functions. |

Every message or data result ends with a newline. Unless explicitly requested, the other stream remains empty. Zero is a valid successful total. Spaces-only names are nonempty. Command words are literal and case-sensitive. Predicate failure from `app.sh port` is status 1 with no output, not an automatically printed error.

The application may be run from any directory. Validation checks the library functions individually, source-time behavior, caller state, and the application from different working directories. It runs relocated protected copies, so hardcoding `~/workspace/functions.sh` is not a substitute for finding the sibling library.

## Independent Challenge

Build a separate `report-lib.sh` and `report.sh` application. Implement a key/value formatter and a quiet level predicate, then compose them in a source-safe entry point. Follow the challenge's exact argument rules, validation order, output, and statuses. Keep formatting, validation, and dispatch responsibilities separate.

## Troubleshooting and Review

| Symptom | Check |
| --- | --- |
| Function call reports command not found | Whether its definition was executed in this shell before the call |
| A caller's value changes unexpectedly | Missing `local`, shared state, or dynamic scope |
| Captured data contains debug messages | Diagnostic output sent to stdout |
| The entire caller exits | A helper used `exit` instead of `return` |
| Failure becomes success after capture | A combined `local` declaration or later command masked the status |
| A wrapper merges arguments | Forwarding used unquoted values or `"$*"` instead of `"$@"` |
| An app only works in its own folder | Library path depends on the working directory |
| Sourcing starts the application | Missing or incorrect direct-execution guard |

Explain why a library is executable code, why a function's data and status are separate channels, and which parts of the caller's environment your helpers may change.

Next: **Strings, Arrays & Pattern Matching** — work with collections and transform text without losing argument boundaries.

## Further Reading

- [GNU Bash manual — shell functions](https://www.gnu.org/software/bash/manual/html_node/Shell-Functions.html)
- [GNU Bash manual — builtins, including local](https://www.gnu.org/software/bash/manual/html_node/Bash-Builtins.html)
- [GNU Bash manual — Bash variables, including BASH_SOURCE](https://www.gnu.org/software/bash/manual/html_node/Bash-Variables.html)
