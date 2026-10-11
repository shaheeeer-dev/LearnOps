## Learning Objectives

- Inspect and transform strings with Bash parameter expansion.
- Distinguish literal text, shell patterns, and extended regular expressions.
- Store and forward values in indexed arrays without losing argument boundaries.
- Use associative arrays for key/value lookups, including empty values.
- Read records into an array and handle missing or sparse elements deliberately.
- Extract regex captures and produce deterministic output from collections.

## Text Is Data, Not Command Syntax

Previous lessons used strings as inputs to conditions and functions. This lesson transforms those values and groups them into collections. Keep Lesson 2's quoting rule: expand data as quoted arguments unless you deliberately want pattern interpretation.

Bash variables cannot store NUL bytes. They are suitable for text and argument lists, not arbitrary binary data. Length, character classes, and case conversion can depend on the locale. The exercises use ASCII text and the validator uses the C locale so their expected results are deterministic.

## String Length and Slicing

```bash
service='billing-worker'
printf 'Length: %s\n' "${#service}"
printf 'First four: %s\n' "${service:0:4}"
printf 'After offset eight: %s\n' "${service:8}"
```

Offsets start at zero. The optional second number is a length, not an ending index. A length longer than the remaining text returns the available portion. An empty value has length zero.

A negative offset counts from the end. Write `${service: -6}` with a space before the negative number so Bash does not interpret `:-` as the default-value operator. Arithmetic offsets are expressions, so do not use unchecked external input as an offset. The exercises use fixed slices.

`${#service}` measures string length; `${#items[@]}` measures the number of assigned array elements. The similar syntax answers different questions.

## Removing Prefixes and Suffixes

```bash
artifact='build/output/app.tar.gz'
printf '%s\n' "${artifact#*/}"
printf '%s\n' "${artifact##*/}"
printf '%s\n' "${artifact%.*}"
printf '%s\n' "${artifact%%.*}"
```

These produce `output/app.tar.gz`, `app.tar.gz`, `build/output/app.tar`, and `build/output/app` respectively.

| Form | Operation |
| --- | --- |
| `${value#pattern}` | Remove the shortest matching prefix |
| `${value##pattern}` | Remove the longest matching prefix |
| `${value%pattern}` | Remove the shortest matching suffix |
| `${value%%pattern}` | Remove the longest matching suffix |

The pattern is a shell pattern. If it does not match, the value stays unchanged. These operations transform text; they do not check the filesystem or interpret a filename extension semantically. A dot in a directory name can therefore matter to a broad suffix pattern.

The outer double quotes protect the result as one argument. They do not disable the pattern syntax inside these parameter-expansion operators. When the pattern itself comes from data and should be literal, quote that inner expansion deliberately, for example `${value#"$literal_prefix"}`.

## Replacement and Case Conversion

```bash
label='Nightly Backup Job'
printf '%s\n' "${label/ /_}"
printf '%s\n' "${label// /_}"
printf '%s\n' "${label,,}"
printf '%s\n' "${label^^}"
```

The first replacement changes only the first space; the doubled slash replaces every match. `,,` lowercases and `^^` uppercases matching characters. A single comma or caret operates on the first character instead. These forms are Bash features, not portable `sh` syntax.

Replacement matches a shell pattern, not an extended regular expression. Keep replacements simple when learning. Bash versions and shell options can give an unquoted `&` special meaning in replacement text; the exercises use fixed underscores and do not depend on that behavior.

Expansion does not normally modify the original value. Assign the result when you want to retain it:

```bash
label=${label,,}
label=${label// /_}
```

This replaces literal spaces individually; it does not trim edges, collapse repeated spaces, or replace tabs automatically. A transformation's exact rules are part of its contract.

## Indexed Arrays Preserve Separate Values

```bash
services=('web api' worker '')
services+=('scheduler')
printf 'Elements: %s\n' "${#services[@]}"
for service in "${services[@]}"; do
    printf '<%s>\n' "$service"
done
```

Each element remains one argument, including the empty string. Capture a script's arguments with `items=("$@")`. Build command arguments as an array and expand `"${args[@]}"` when calling the command; do not assemble a command string and pass it to `eval`.

| Form | Meaning |
| --- | --- |
| `${items[0]}` | Value at index zero |
| `${#items[@]}` | Number of assigned elements |
| `"${items[@]}"` | Each element as a separate argument |
| `"${items[*]}"` | Elements joined into one word using the first character of `IFS` |
| `"${!items[@]}"` | Assigned indices |
| `items+=("$value")` | Append an element |

With an empty array, `"${items[@]}"` contributes no arguments. A command such as `printf '<%s>\n' "${items[@]}"` can still print `<>` because its format requests a value even when no values were passed. Loop over elements when zero elements must mean zero records.

Index expressions use arithmetic. Validate external indices before using them, and do not treat untrusted expressions as indices.

### Sparse arrays and deletion

```bash
items=([0]='alpha' [3]='delta')
unset 'items[0]'
for index in "${!items[@]}"; do
    printf '%s=<%s>\n' "$index" "${items[index]}"
done
```

Deleting index zero does not shift index three down. The element count is not necessarily the highest index plus one. Quote an `unset` argument containing brackets so the shell does not expand it as a filename pattern.

A missing element and an assigned empty value differ. `${items[2]-fallback}` uses a fallback for a missing element; `${items[2]:-fallback}` also replaces an assigned empty value. `unset items` removes the whole array.

## Associative Arrays Map Keys to Values

```bash
declare -A ports=([web]='8080' [metrics]='9090' [disabled]='')
key='disabled'
if [[ -n "$key" && ${ports[$key]+present} ]]; then
    printf 'Configured value: <%s>\n' "${ports[$key]}"
else
    printf '%s\n' 'Unknown key' >&2
fi
```

Declare an associative array with `declare -A` before using string keys. A plain array is indexed, so subscripts would otherwise be arithmetic expressions. Associative keys must be nonempty. Check an empty lookup key before evaluating a subscript.

The `+present` expansion tests assignment, not whether the value is nonempty. Here `disabled` exists and intentionally maps to an empty string. Testing only `-n` on its value would incorrectly treat it as missing.

Use `"${map[@]}"` for values and `"${!map[@]}"` for keys. Associative iteration order is unspecified. If output must follow insertion order, maintain a separate indexed array of keys as they are first encountered.

Inside a function, `local -A map=()` creates a local associative array. Bash 4 or newer is required for associative arrays; the LearnOps Linux environment supports them. Validate keys under your interface's rules and avoid inserting untrusted subscripts into arithmetic expressions or `eval`.

## Read Text Records into an Array

```bash
mapfile -t records < records.txt
printf 'Records: %s\n' "${#records[@]}"
```

`mapfile`, also called `readarray`, reads input into an indexed array. `-t` removes the delimiter newline. It preserves spaces, backslashes, empty records, and a final nonempty fragment without a newline. An empty file produces an empty array; a file containing one newline produces one empty element.

Without a named input file, `mapfile -t records` reads stdin. Without `-t`, delimiter newlines remain in the elements. Avoid `records=($(cat file))`: it splits words, expands patterns, and loses record boundaries.

`mapfile` stores the input in memory. A streaming `while IFS= read -r ...` loop is more suitable for very large inputs or when you need to process records incrementally. The fixtures here are intentionally small.

## Shell Patterns and Filesystem Globs

| Pattern | Meaning |
| --- | --- |
| `*` | Any sequence, including empty |
| `?` | Exactly one character |
| `[abc]` | One character from the set |
| `[0-9]` | One character in the range, under the relevant locale rules |
| `[!abc]` | One character outside the set |

A pattern used by `[[ "$value" == $pattern ]]` matches the string. It does not consult the filesystem. Keep `$pattern` unquoted there when its contents are intentionally a pattern; quote it for literal equality.

In a command argument such as `printf '%s\n' *.log`, filename expansion searches the current directory. With ordinary Bash defaults, an unmatched pattern remains literal. `shopt -s nullglob` makes unmatched patterns disappear, while `failglob` reports an error. Those options change shell behavior and should be scoped deliberately rather than enabled silently inside a reusable helper. Leading-dot filenames also have special default matching rules.

Extended glob forms such as `@(one|two)` and `!(pattern)` belong to Bash's extended pattern syntax, not regex syntax. Their availability depends on context and options. The lesson tasks use only basic patterns so you can focus on the distinction between matching text and expanding filenames.

## Regular Expressions and Captures

Bash's `[[ string =~ regex ]]` uses a POSIX extended regular expression. Unlike the shell-pattern equality test, an unanchored regex can match a substring. Anchor both ends when the whole input must match.

```bash
record='worker:ready'
pattern='^([a-z]+):(ready|paused)$'
if [[ "$record" =~ $pattern ]]; then
    component=${BASH_REMATCH[1]}
    state=${BASH_REMATCH[2]}
    printf '%s is %s\n' "$component" "$state"
fi
```

The regex is stored as quoted text during assignment, but expanded unquoted on the right side of `=~` so it remains a regex. Quoting that expansion would make it a literal match. Group zero is the whole match; numbered groups contain captures. Copy captures promptly because a later regex test can replace `BASH_REMATCH`.

A regex `.` means any character, so use `\.` for a literal dot. `*` repeats the preceding regex element, unlike a glob's standalone wildcard. `+` means one or more repetitions. Regex validity and match failure are different outcomes: Bash returns status 2 for an invalid regex and 1 for a valid regex that does not match.

Do not assume syntax from another regex engine works here. These tasks use fixed, known-valid expressions and extract digit strings as text; leading zeros in version components are preserved rather than interpreted as arithmetic.

## Independent Practice

Create executable ordinary scripts in `~/workspace` using `#!/bin/bash` and LF endings. Use Bash string expansion, arrays, and patterns rather than outsourcing the exercises to Python, `awk`, or `sed`. There are no guided solutions. Inputs are ASCII. Do not prompt, modify files, change directories, or launch background work.

All output records end with a newline. Success exits 0 with empty stderr. Wrong argument counts produce no stdout, stderr `invalid arguments`, and exit 2. Other errors are specified below. Preserve spaces, empty values, percent signs, and literal metacharacters as data.

| Script | Contract |
| --- | --- |
| `text.sh` | Exactly one argument. Print five lines: its length, first three characters, lowercase form, uppercase form, and the original with every literal space replaced by `_`. Empty input is valid. |
| `parts.sh` | Exactly one argument. Print the text after the first slash, after the last slash, before the last dot, and before the first dot. If a separator is absent, retain the whole value for that operation. Treat this as text, not filesystem parsing. |
| `list.sh` | Store all arguments in an indexed array, append `complete`, print the element count, then each element as `index=<value>` with zero-based indices. |
| `lookup.sh` | Exactly one key. Use an associative array with frontend=8080, worker=9090, cache=6379, and admin assigned an empty value. Print the value if the key exists, including a blank line for admin. Unknown or empty key: stderr `unknown key`, exit 1, no stdout. |
| `match.sh` | Require at least one argument: a basic shell pattern. Print each remaining argument that matches it, unchanged and in input order. No candidates or no matches produces no output and exit 0. Do not expand filesystem names. |
| `release.sh` | Exactly one release string shaped NAME-vMAJOR.MINOR.PATCH. NAME starts with a lowercase ASCII letter and continues with zero or more lowercase letters or digits. Each version component has one or more digits. Match the whole string, print name, major, minor, and patch on separate lines, and preserve leading zeros. Invalid release: stderr `invalid release`, exit 1, no stdout. |

For `parts.sh`, a leading dot can produce an empty prefix and a trailing slash an empty suffix; there are no special dotfile or directory rules. In `match.sh`, matching is case-sensitive and the caller must quote patterns intended as literal arguments to the script.

## Independent Challenge

Read stdin records into an indexed array and render a numbered manifest; count validated service names with associative storage while preserving first-seen order; and normalize then filter a collection of tags. Follow the exact task contracts, including blank records, late invalid input, order, and literal-space replacement.

## Troubleshooting and Review

| Symptom | Check |
| --- | --- |
| An empty element disappears | Whether array construction and expansion were quoted |
| An empty array prints one record | Whether `printf` ran without any value arguments |
| A deleted array slot changes assumptions | Sparse indices versus element count |
| A configured empty value looks missing | Presence testing versus nonempty testing |
| Report order changes | Unspecified associative-array iteration order |
| A regex unexpectedly matches extra text | Missing anchors or an unescaped dot |
| Regex capture values disappear | A later match overwrote `BASH_REMATCH` |
| Filenames appear instead of a pattern | The caller or script expanded an unquoted glob |

Explain which parts of your script interpret patterns and which parts must preserve literal data. That boundary is more important than memorizing every operator.

Next: **Pipes, Redirection & Data Flow** — connect commands while controlling streams, descriptors, and failure behavior.

## Further Reading

- [GNU Bash manual — parameter expansion](https://www.gnu.org/software/bash/manual/html_node/Shell-Parameter-Expansion.html)
- [GNU Bash manual — arrays](https://www.gnu.org/software/bash/manual/html_node/Arrays.html)
- [GNU Bash manual — pattern matching](https://www.gnu.org/software/bash/manual/html_node/Pattern-Matching.html)
- [GNU Bash manual — conditional constructs](https://www.gnu.org/software/bash/manual/html_node/Conditional-Constructs.html)
