## Learning Objectives

- Define options, operands, defaults, help, and exit-status contracts.
- Parse short options with getopts and handle missing values explicitly.
- Preserve empty, spaced, wildcard, and dash-leading arguments.
- Validate the entire invocation before producing results.
- Organize subcommands and required or repeated option policies.
- Support stdin and files without evaluating user input.

## From a Script to a Command

Previous lessons built transformations. A reusable command also needs a predictable interface: what arguments mean, where results go, and how failures are reported. Separate parsing, validation, and execution. A late invalid service name should not leave half a deployment plan on stdout or trigger an action before the rest of the request is checked.

## Options and Operands

```text
audit -v -e stage -- service-a service-b
```

Here `-v` is a flag, `-e` requires a value, and the service names are operands. `--` ends option scanning when encountered as a delimiter. Short options may be clustered, and values may be attached: `-veprod` can mean `-v` followed by `-e prod`.

Bash getopts stops at the first non-option. In `tool first -v`, the later `-v` remains an operand; the parser does not move it ahead of `first`. A lone `-` normally behaves as an operand. Define and document the ordering rule instead of assuming every CLI behaves the same way.

An option requiring a value can consume text that looks like another option. `-p --` may assign the literal `--` to `-p`; it is not a delimiter in that position. The parser handles syntax, while your script decides whether the consumed value is meaningful.

## Preserve the Argument Vector

```bash
items=("$@")
for item in "${items[@]}"; do
    printf '<%s>\n' "$item"
done
```

Quoted `"$@"` preserves every argument, including empty values. Unquoted `$@` can split whitespace and expand wildcards. `"$*"` joins the values into one string. Neither preserves the original interface.

Avoid building command strings and executing them with eval. Build a command array and invoke `"${command[@]}"` instead. A literal `$(id)` provided as an argument must remain data. Use fixed printf formats so percent signs in data are not interpreted as formatting. When forwarding filenames, use `--` with commands that support it; do not assume every builtin has the same option conventions.

## Parsing Short Options

getopts is a Bash builtin. In its option string, a colon after a letter means that option requires a value. A leading colon enables silent parser errors, allowing the script to supply consistent diagnostics.

```bash
verbose=0
target=local
OPTIND=1
while getopts ':vt:' option; do
    case "$option" in
        v) verbose=1 ;;
        t) target=$OPTARG ;;
        :) printf '%s\n' 'missing option value' >&2; exit 2 ;;
        \?) printf '%s\n' 'unknown option' >&2; exit 2 ;;
    esac
done
shift "$((OPTIND - 1))"
```

This is a parser illustration, not a complete exercise solution. In silent mode a missing value produces `:` and an unknown option produces `?`; OPTARG identifies the option involved. For a successful value option, OPTARG contains its value.

OPTIND identifies the next unconsumed argument. Shift by OPTIND minus one after scanning to expose the operands. A fixed shift count fails for attached values, clusters, and repeated options. Check operand counts only after this shift.

Bash getopts does not provide the same optional-value or long-option behavior as GNU external getopt. Prefer required values with defaults for absent options. Explicit case branches are enough for a small, documented set of long informational options; do not silently claim general long-option support.

## Parser State and Functions

A new script starts with fresh state, but multiple parses in the same shell require resetting OPTIND. Use local parser state for a reusable function:

```bash
parse_options() {
    local OPTIND=1 OPTARG option
    while getopts ':v' option "$@"; do
        case "$option" in
            v) printf '%s\n' 'verbose requested' ;;
            *) return 2 ;;
        esac
    done
}
```

The explicit quoted arguments are the list being parsed. A shift inside a function changes the function's positional parameters, not the caller's. Decide how a function communicates parsed results rather than assuming local assignments or shifts modify the caller.

## Defaults and Semantic Validation

Initialize defaults before parsing. Validate each supplied option value when received, then validate all operands before output. getopts does not know whether a string is an environment name or a bounded replica count.

For a small count domain, `[[ "$value" =~ ^[1-3]$ ]]` rejects signs, leading zeros, decimals, expressions, and huge numbers. For larger domains, validate decimal syntax and input size before arithmetic. Do not use arithmetic evaluation itself as a validator for arbitrary input.

Use an allowlist for named values, such as `case "$environment" in dev|prod)`. Repeated flags may be idempotent; value options may overwrite, accumulate, or fail. Specify the policy. Under this lesson's last-wins rule every value must still be valid: a forbidden value does not become acceptable because a later option replaces it.

Track required-option presence separately from its value. A default or an empty string is not always proof that an option was supplied. A counter can also reject duplicates even when their values are identical.

## Help, Version, and Errors

Help should state purpose, usage, options, defaults, and operand meaning. Explicitly requested help normally goes to stdout with status 0. Misuse diagnostics go to stderr with a nonzero status. This lesson uses 2 for invocation errors and 1 for a file-read failure; other tools may use other conventions.

Define help precedence. Exiting immediately when -h is seen may ignore later invalid arguments. The small help exercise accepts only one informational argument so the behavior is unambiguous.

Keep progress messages out of data output. A pipeline consumer should receive results, not banners mixed into them. Avoid leaking credentials through arguments, diagnostic logs, or verbose output.

## Subcommands

```text
service-tool status api
service-tool plan -e prod api
```

Check that a command exists, save it, shift it away, and dispatch with case. Each branch has its own argument grammar. A status branch with no option parser can legitimately accept a name beginning with a dash. Global options exist only if you implement them explicitly.

Reset parser state when a subcommand begins its own parse. Keep dispatch small and put substantial work in functions. A plan or dry run must not perform the proposed operation: rendering a command is separate from executing it. The challenge prints plans and never deploys or writes destination files.

## Stdin and Files

A common convention is `-` for stdin. This lets a tool participate in pipelines while optionally accepting a file path.

For exact byte copying, use a streaming tool such as cat. Command substitution strips trailing newlines and cannot preserve NUL bytes in a Bash variable. Quote paths and pass them as arguments, not as pieces of executable source.

A readability check can improve an error message, but does not guarantee the subsequent read will succeed if the filesystem changes. Check the copy operation's status too. The assessment uses stable fixtures, not concurrent filesystem mutations.

A destination argument does not inherently imply a write. The challenge's required destination is only reported as text. Keep that distinction clear in both implementation and documentation.

## Packaging a Reusable Tool

Use an executable file with the intended interpreter and a clear entry point. Test direct execution in a fresh process. A script that works only when sourced into a shell with preexisting variables is not yet a reliable CLI.

Personal commands can live in a directory such as ~/.local/bin on PATH. Do not modify PATH or install globally during normal execution. Use command -v to check external dependencies and explain missing dependencies clearly.

If environment variables supply defaults, document precedence, for example built-in default, then environment, then explicit option. Validate every source. These exercises omit environment overrides and configuration files to keep behavior deterministic. The next lesson develops failure handling and diagnostics further.

## Independent Practice

Create ordinary executable Bash scripts in ~/workspace with #!/bin/bash and LF endings. Use getopts for short options, case for explicit help, and cat for byte copying. There are no guided walkthroughs.

Every invocation error must produce no stdout, exactly `invalid arguments\n` on stderr, and exit 2 before output or reading stdin. Successful scripts exit 0 with empty stderr. Arguments are ASCII without CR, LF, or NUL. Report records end with a newline. No prompts, background work, or file changes.

Options precede operands. Honor clusters, attached values, and --. After the first operand or delimiter, remaining values are operands. Repeated flags are idempotent. Repeated value options use the last value, but every supplied value must be valid. Only help.sh supports long informational options.

| Script | Exact contract |
| --- | --- |
| flags.sh | Accept -v and -n, no operands. Print `verbose=N` then `dry_run=N`, each 0 or 1, defaulting to 0. |
| options.sh | Accept -e dev, stage, or prod and -r a single digit from 1 through 5. No operands. Defaults dev and 1. Print `environment=VALUE` then `replicas=N`. |
| operands.sh | Accept -p PREFIX, default item, empty prefix allowed. Require at least one arbitrary operand. Print `PREFIX=<OPERAND>` for each, preserving spaces, empty values, wildcards, and dash-leading operands after --. |
| help.sh | Accept exactly one of -h, --help, --version. Help is `Usage: tool [OPTIONS] ITEM` plus newline. Version is `tool 1.0` plus newline. All other invocations fail. |
| repeat.sh | Accept -n COUNT, default 1, exactly one digit from 1 through 3. Require exactly one arbitrary text operand, including empty. Print that text plus newline COUNT times. |
| input.sh | Accept -f SOURCE, default -, no operands. Empty SOURCE is an invocation error. For -, copy stdin byte-for-byte. Otherwise copy a readable regular file. Missing, unreadable, or nonregular paths emit only `cannot read input\n` to stderr and exit 1. |

The input fixture `/opt/cli-practice/input notes.txt` contains alpha, a blank record, and last without a final newline. `/opt/cli-practice/empty.txt` is empty. Copying must not add a newline. Read failures after partial copying are outside the fixed assessment, but still check command status.

Examples:

- `operands.sh -p tag -- -x` prints `tag=<-x>`.
- `operands.sh first -p new` prints three operands with the default prefix.
- `operands.sh -p -- name` uses -- as the prefix value.
- `repeat.sh -n2 ''` prints two blank records.

Validation checks observable behavior rather than one exact implementation. Use the required techniques to practice the lesson.

## Scenario and Challenge

The scenario demonstrates argument corruption through unquoted expansion. The challenge combines parsing and validation into a deployment plan, a two-subcommand dispatcher, and a required-output-option interface. The challenge panel specifies exact grammars and output formats. None of these scripts deploy or write destination files.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Spaced or empty operands change | Unquoted expansion or joined argument strings |
| Options appear as operands unexpectedly | Missing shift using OPTIND |
| A second parser skips options | OPTIND was not reset |
| Unexpected builtin diagnostics | Missing leading colon or error branches |
| A late invalid argument leaves output | Rendering began before complete validation |
| A dash-leading name becomes an option | Missing delimiter or unclear operand rules |
| Missing values reach arithmetic | Syntax and semantic validation were conflated |
| Byte copying changes trailing newlines | Command substitution stored the stream |
| Repeated required option accepted | Presence and duplicate policies were not tracked |

## Recap and Next Lesson

Preserve argument boundaries, define a precise grammar, and separate parsing, validation, and execution. Treat output as an interface for both people and programs.

Next: **Error Handling, Debugging & Testing**, including explicit failure handling, shell options, traces, and regression checks.

## References

- [GNU Bash manual — getopts and Bourne shell builtins](https://www.gnu.org/software/bash/manual/html_node/Bourne-Shell-Builtins.html)
- [GNU Bash manual — special parameters](https://www.gnu.org/software/bash/manual/html_node/Special-Parameters.html)
