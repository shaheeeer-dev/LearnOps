## Learning Objectives

- Write pattern/action rules and organize initialization and final reports.
- Choose field separators and distinguish fields from the original record.
- Calculate numeric results and format reports consistently.
- Aggregate values with associative arrays and explicit output ordering.
- Pass values safely from Bash and organize reusable awk functions.
- Validate data before publishing a result and combine input files correctly.

## From Stream Edits to Reports

Lesson 10 used sed to select and rewrite text. awk adds fields, arithmetic, variables, arrays, conditions, and functions to record processing. It can produce a useful report in one pass instead of repeatedly launching tools for each input line.

Use awk for line-oriented data with a clear grammar. Default whitespace fields, simple TSV, and fixed delimiter records are good starting points. A comma separator alone does not parse quoted CSV, and regular expressions do not turn awk into a JSON parser.

The lab uses the system `awk` command. Examples and graded exercises use its common language features rather than depending on GNU-only functions. GNU `gawk`, `mawk`, and other implementations differ in extensions. The exercises use bounded ASCII data and `LC_ALL=C` for predictable character classes and decimal formatting.

## Patterns and Actions

An awk program consists of rules:

```awk
pattern { action }
```

For each input record, awk evaluates ordinary rules in order and executes the actions whose patterns match. Multiple rules can run for one record. An omitted pattern matches every record; an omitted action means print the current record.

```bash
awk '{ print $1 }' requests.txt
awk '/ERROR/ { print $0 }' events.log
awk '/ERROR/' events.log
```

Keep the program in single quotes so Bash does not expand `$1` as a shell argument. awk's `$1` is the first field, `$2` the second, and `$0` the whole current record. `$NF` is the last field because `NF` holds the field count. Guard empty records before using a computed field reference that could become negative.

`BEGIN` runs before ordinary input processing. `END` runs after processing finishes, even for empty input:

```bash
awk 'BEGIN { print "Report begins" }
     { count++ }
     END { print "Records", count + 0 }' requests.txt
```

The `+ 0` forces a numeric zero when no records initialized the variable. For a longer program, put the code in a file and run `awk -f report.awk input.txt`. This improves readability without changing the execution model.

## Records, Fields, and Separators

Normally one newline-delimited input record is processed at a time. A final nonempty record without a newline is still processed. `RS` controls input record separation and `ORS` controls the suffix added by `print`; both default to newline. The special empty `RS` value supports paragraph records, while multi-character or regex record separators have portability differences. The exercises retain ordinary newline records.

The default `FS` value, a single space, has special behavior: it ignores leading and trailing whitespace and treats runs of spaces or tabs as one separator. That is convenient for column-like text but loses empty fields in TSV data.

```bash
awk -F '\t' 'BEGIN { OFS="\t" } { print $1, $3 }' services.tsv
```

An explicit tab separator preserves adjacent empty fields. `FS` controls input splitting; `OFS` controls separators inserted by `print` between comma-separated expressions. Set `FS` in `BEGIN` or with `-F` before input is read, not in a normal action after the first record has already been split.

```awk
print $1, $2   # two expressions, separated by OFS
print $1 $2    # string concatenation, no inserted separator
```

`NF` counts fields, not characters. A blank record under default whitespace splitting has zero fields. `NR` counts all input records so far, `FNR` counts records in the current input file, and `FILENAME` identifies that file.

## Keeping the Original Record

```bash
awk '$2 + 0 > 75 { print $0 }' durations.txt
```

This selects by a field but prints the original record, including its spacing. Assigning to a field, such as `$2 = $2 + 1`, generally rebuilds `$0` using `OFS`, which can normalize the original separators. Assigning to `$0` causes fields to be recomputed when needed.

Save a copy before editing fields if both representations are needed. Avoid `$1=$1` as an unexplained trick: it intentionally reconstructs the record and may discard formatting that the caller expects to preserve.

## Conditions and Numeric Values

Patterns can be regex matches, comparisons, or compound conditions:

```awk
$1 == "api" && $2 + 0 >= 75 { print }
$1 ~ /^worker-/ { print }
$1 !~ /^test-/ { print }
```

`~` and `!~` apply regular-expression matching to a value. `==` tests equality; it is not the same operation. awk regexes use extended syntax. Numeric and string comparisons depend on operand values and types, so make numeric intent explicit after establishing a valid input grammar.

Arithmetic operators include `+`, `-`, `*`, `/`, `%`, increment, and compound assignment such as `total += value`. Division is not restricted to integers. `int()` truncates toward zero; it does not round to the nearest integer. Floating-point representation is not exact for every decimal value or arbitrarily large integer.

A value such as `12oops` can still yield a numeric prefix when coerced. Conversion is not validation. Check the entire field first when input is untrusted:

```awk
$2 !~ /^[0-9]+$/ { failed=1; exit 2 }
{ total += $2 + 0 }
```

Leading zeros are ordinary decimal input in the exercises. Exact identifiers such as version components should remain strings rather than being converted just because they contain digits. Bound numbers when exact totals matter, and do not use binary floating point as a general currency accounting system.

## Formatting Reports

`print` appends `ORS`; `printf` uses only the format you supply:

```awk
printf "%s\t%d\t%.2f\n", service, count, average
```

Use `%s` for strings, `%d` for bounded integer counts, and `%.2f` for two fractional digits. Formatting rounds for display; it does not change the stored value. Never use input as the format itself: `printf "%s\n", value` preserves a literal `%` in data safely.

A report needs explicit empty-input behavior. Check the denominator before division. For a maximum, initialize from the first value rather than zero; otherwise an all-negative dataset incorrectly reports zero.

```awk
{
    value = $1 + 0
    total += value
    if (NR == 1 || value > largest) largest = value
}
END {
    if (NR) printf "Average %.2f\n", total / NR
    else print "No observations"
}
```

The assessed report uses a fixed four-line format instead of this example's wording. Do not infer a successful calculation merely from the existence of some output: validation errors can occur after earlier records have been processed.

## Associative Arrays and Explicit Ordering

Arrays map keys to values:

```awk
{ totals[$1] += $2 + 0 }
```

Array keys are commonly strings. Numeric-looking keys may be normalized through conversions, so the exercise service names start with lowercase letters.

Use `key in array` to check membership. `array[key]` as a condition checks the value's truthiness, which treats a valid zero or empty value as false. Reading a missing element can also create it, so prefer membership when presence is the actual question.

A `for (key in array)` traversal has no portable first-seen or lexical order. Store keys separately when order is part of the report contract:

```awk
{
    key = $1
    if (!(key in totals)) order[++size] = key
    totals[key] += $2 + 0
}
END {
    for (i=1; i<=size; i++) {
        key=order[i]
        print key, totals[key]
    }
}
```

The order array uses ordinary associative storage with numeric subscripts. `delete array[key]` removes one entry. Traditional multidimensional syntax such as `count[service,status]` combines subscripts using `SUBSEP`; GNU arrays of arrays are a separate extension. Do not assume GNU sorting helpers such as `asorti()` are available in every `awk` executable.

Aggregation retains one value per key and therefore uses memory proportional to distinct keys. A streaming parser is not automatically a constant-memory program.

## Strings and Functions

Useful standard functions include `length`, `substr`, `index`, `split`, `tolower`, `toupper`, `sub`, and `gsub`.

```awk
{
    label = toupper($0)
    gsub(/ /, "_", label)
    print label
}
```

`sub` replaces the first match; `gsub` replaces all matches and returns the number of substitutions. They mutate their third argument, or `$0` if it is omitted. Their return value is a count, not the transformed string. Replacement ampersands and backslashes have special meaning, as with sed, but escaping details differ; do not reuse an escaping recipe blindly.

`substr(text, start, length)` uses one-based positions. `index(text, needle)` returns the first matching position or zero. `split(text, parts, separator)` populates an array and returns the number of resulting fields. Choose separators according to the actual grammar rather than applying default whitespace splitting everywhere.

Define functions for repeated calculations:

```awk
function milliseconds(seconds) {
    return seconds * 1000
}
{ printf "%.0f\n", milliseconds($1 + 0) }
```

Variables are generally global unless they are function parameters. A common awk convention lists extra unused parameters at the end of a function declaration to provide locals. Scalars are passed by value and arrays by reference. Keep side effects explicit; an accidental global loop index can alter another part of a report.

## Passing Values from Bash

```bash
threshold=75
awk -v limit="$threshold" '$2 + 0 >= limit { print }' durations.txt
```

`-v` assignments are available in `BEGIN`. Ordinary command-line `name=value` assignments are applied at their position among file arguments, so their timing differs. Do not splice external text into the program source.

awk may interpret escape sequences in command-line assignment values. When a literal string containing backslashes must be transferred unchanged, an environment variable can be appropriate:

```bash
REPORT_LABEL='path\name' awk 'BEGIN { print ENVIRON["REPORT_LABEL"] }'
```

`ENVIRON` exposes environment strings without turning them into program code. Environments still cannot carry NUL bytes. Reading a value safely also does not make it safe to later use as a regex, a format string, a shell command, or an output filename without considering that destination's rules.

## Multiple Files and Lookup Tables

The common `NR == FNR` idiom is only safe for identifying the first file when that file has at least one record. If it is empty, both counters also match in the second file.

For two distinct explicit input paths, identify the mapping file directly:

```awk
FILENAME == ARGV[1] {
    values[$1] = $2
    next
}
{
    key=$1
    if (key in values) print key, values[key]
    else print key, "missing"
}
```

Run this with a suitable separator and the mapping path followed by the requests path. `next` stops processing rules for the current record and reads another one; it does not exit the whole program. The challenge guarantees distinct readable absolute paths, including paths with spaces, and unique mapping keys. This avoids command-line assignment ambiguity and defines the lookup policy clearly.

GNU `BEGINFILE` and `ENDFILE` offer explicit per-file hooks but are not used by the exercises. `getline` supports manual reads, yet it changes which counters, fields, and buffers update depending on its form. Check its return value: 1 for a record, 0 for EOF, and -1 for an error. Prefer ordinary record rules unless manual input is necessary.

## Validation, exit, and END

An `exit` from an ordinary action still runs `END`. Guard final reporting with a failure flag:

```awk
invalid_condition {
    failed=1
    print "invalid record" > "/dev/stderr"
    exit 2
}
{ total += $2 + 0 }
END {
    if (!failed) printf "total=%d\n", total
}
```

`/dev/stderr` is available in this Linux lab. Do not print per-record success output if the contract requires **no stdout at all** after any later invalid record. Accumulate the result and publish only from the guarded `END` block. This makes the output atomic with respect to validation, though it does not solve all I/O failures or transactional file updates.

Redirection in awk opens an output destination that may remain open across records. `close()` releases it when needed; opening a new output per key without closing can exhaust resources. Commands through `system()` or output pipes add shell execution and are outside these exercises. Avoid constructing commands from record contents.

## Independent Practice

Create executable ordinary Bash scripts in `~/workspace` with `#!/bin/bash` and LF endings. Use **awk** for processing; Bash may validate argument counts. Do not implement transformations with Python, sed, grep, sort, or shell loops. There are no guided walkthroughs.

Wrong argument count must produce no stdout, exactly `invalid arguments\n` on stderr, and exit 2 before reading input. Valid invocations exit 0 with empty stderr. Inputs are ASCII without NUL or CR and may lack a final newline; each output record must end with one. Data is bounded to 1000 records and numeric magnitudes at most 100000. Set `LC_ALL=C`. No prompts, file changes, or background work.

| Script | Required behavior |
| --- | --- |
| `fields.sh` | No arguments. Each input record has exactly three tab-separated fields, possibly empty. Print fields 1 and 3 separated by one tab. Spaces inside fields are data. |
| `slow.sh` | No arguments. Input has service and nonnegative integer duration separated by a tab. Print the original whole record when duration is at least 100. Leading zeros are decimal; preserve the original text. |
| `stats.sh` | No arguments. Input is one signed integer per record, with no blank records. Print four lines in order: `count=N`, `sum=N`, `max=N`, `average=N.NN`. Empty input prints count, sum, and max as 0 and average as 0.00. |
| `totals.sh` | No arguments. Input has a service and nonnegative integer amount separated by a tab. Print one `service\tTOTAL` record per service in first-seen order. Services match `[a-z][a-z0-9_-]*`. Zero totals still count as seen. |
| `annotate.sh` | No arguments. Accept arbitrary text records, including blank ones. Print `NR\tNF\tORIGINAL`, using default whitespace field counting and preserving the original record's spaces and tabs. NR starts at 1. |
| `labels.sh` | No arguments. Uppercase each whole record, then replace every literal space with `_`. Do not collapse repeated spaces or replace tabs. Preserve empty records and other characters. |

Here `\t` and `\n` denote actual tab and newline characters. Empty input produces no output except for the explicit `stats.sh` empty report. Standard-task inputs satisfy the declared grammars; malformed-record rejection is assessed separately in the challenge. Validation checks behavior rather than one exact implementation.

Example statistics input `2`, `4`, `9` produces:

```text
count=3
sum=15
max=9
average=5.00
```

For totals, `worker 0`, `api 10`, then `worker 2` as tab-separated records must report worker before api, with totals 2 and 10. Output order does not become alphabetical just because an array is used.

## Scenario and Challenge

The scenario demonstrates two lookup bugs: an empty mapping misclassified by `NR==FNR`, and a valid zero or empty value misclassified as missing. Fixture files are in `/opt/awk-practice`.

The three independent challenge scripts validate a complete input before reporting a total, look up request keys with explicit missing-value behavior, and produce per-service request statistics. The challenge panel defines field grammars, failure behavior, file arguments, and empty-input results. Follow those contracts without adding headers or diagnostics to successful output.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Empty TSV columns disappear | Default whitespace splitting used instead of a tab separator |
| Original spacing changes | A field was assigned or the record reconstructed |
| Averages divide by zero | Empty input was not handled before division |
| Maximum is zero for negative data | Maximum initialized to zero instead of the first value |
| Totals print in unpredictable order | Associative-array iteration used without an explicit order list |
| Zero or empty mapping value becomes UNKNOWN | Truthiness used instead of membership |
| Requests vanish with an empty map | NR==FNR used as a file identifier |
| Invalid input still prints a total | END output is not guarded after exit |
| Literal percent signs change formatting | Input used as printf's format argument |
| String transformation prints a number | sub/gsub return count confused with the modified value |

## Recap and Next Lesson

Choose separators and types deliberately, preserve the original record when needed, and define empty-input and output-order behavior. Publish reports only after the required validation succeeds.

Next: **Building Command-Line Tools**, combining reusable scripts with options, `getopts`, help text, and clear command interfaces.

## References

- [GNU awk manual](https://www.gnu.org/software/gawk/manual/gawk.html)
- [GNU awk — input summary](https://www.gnu.org/software/gawk/manual/html_node/Input-Summary.html)
- [GNU awk — exit statement](https://www.gnu.org/software/gawk/manual/html_node/Exit-Statement.html)
