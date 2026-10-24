# Shell Scripting lab validation

Lesson 1 follows the Linux lesson contract: notes, metadata, ten quiz questions,
interview questions, a troubleshooting scenario, five guided tasks, and a separate
three-task challenge. Its existing slug and catalog ID are preserved.

Run from the repository root with Docker available:

```sh
docker build -f backend/docker/Dockerfile.lab -t learnops-lab:latest .
python3 backend/scripts/test_shell_labs.py
```

The suite uses disposable containers with the same restricted capabilities,
network isolation, learner identity, and resource limits as the application.
It checks fresh, partially solved, complete, and incorrect submissions for both
lab modes, including interpreter selection, permissions, comments, syntax,
exact output, real exit status, and saved status. It also checks CRLF files,
symlinks, forged validation output, timeouts, repeated validation, and that
submitted scripts execute as learner rather than root.

Validators snapshot regular learner-owned submissions before executing them.
They reject oversized files and invalid shebangs, syntax-check with Bash, then
run protected copies with closed standard input and bounded output and runtime.
They capture stdout and stderr rather than trusting learner-generated result
rows. The saved status must already exist before validation starts. Validation
executes scripts, so lesson exercises explicitly use small, noninteractive scripts.

CI runs this suite after building the lab image. Catalog migration tests also
check that fresh and upgraded installations use the revised title while
preserving the existing Shell Scripting lesson ID.

## Lesson 2 and later exercise style

Starting with Variables, Quoting & Expansion, lesson practice provides outcomes
and input/output requirements without guided solutions or command-by-command
walkthroughs. Keep explanatory examples separate from exercise answers.

Lesson 2 has five independent tasks and a separate three-task challenge. Checks
vary environment values across spaces, empty strings, percent signs, and literal
wildcards, distinguish unset from empty defaults, and vary the working directory.
The supplied child helper demonstrates exported values. Validation tests behavior;
it does not try to prove which Bash syntax a learner used to produce equivalent
results. Scripts run as learner in protected snapshots with bounded runtime.
The suite covers incorrect quoting, missing exports, hardcoded answers, default
semantics, executable permission, timeouts, and repeat validation. Fresh-install
and upgrade catalog tests verify the Lesson 1 prerequisite.

## Concurrent learners and CI runners

The suite keeps 40 processes alive in a separate restricted container using the
same learner UID while testing Shell Scripting exercises. This reproduces the CI failure where
builtin-only scripts passed but a valid script launching `id` failed.

Do not add a per-UID `RLIMIT_NPROC` to the validator: Linux accounts for that limit
across containers sharing the same host UID. Production and test labs instead use
Docker's per-container `PidsLimit` of 256. CPU, output-size, and execution-time
limits remain in each validator, and submitted code still runs as learner.

## Lesson 3 input and output contract

Input, Output & Script Arguments adds five independent tasks and three challenge
tasks. Validators supply positional arguments and bounded stdin through a
file-backed descriptor, then compare stdout, stderr, and exit status separately.
Cases cover zero arguments versus empty arguments, spaces and wildcard literals,
forwarding, shift, whitespace and backslashes in read input, blank lines versus
EOF, incomplete records, filenames with spaces, empty files, and missing final
newlines. Incomplete two-line records must not emit partial results.

The same protected-snapshot execution, learner identity, timeout, and container
process limit apply. The suite runs with concurrent same-UID activity, including
calls to external helpers. Catalog tests check the Lesson 2 prerequisite in both
fresh and upgraded installations. Exercises provide requirements, not solutions.

## Lesson 4 decision contracts

Conditions & Decision Making provides five independent exercises and a three-task
challenge. Cases cover argument counts, empty versus whitespace-only strings,
literal actions, canonical bounded decimal input, inclusive threshold boundaries,
command failures, role/state conjunctions, case-sensitive suffixes, and file type,
size, and readability. Fixtures include valid and broken symlinks, an empty file,
an unreadable file, a directory, and a FIFO. Checks run as learner, preserving
permission semantics. Validators check behavior rather than prescribing one exact
syntax. Both lab modes retain the isolated execution and same-UID regression
coverage. Catalog checks verify the Lesson 3 prerequisite on fresh and upgraded
databases. No guided solutions are included in the learner content.

## Lesson 5 arithmetic and loop contracts

Arithmetic & Loops has six independent tasks and three challenge tasks. Checks
cover bounded canonical integers, zero divisors, integer quotient and remainder,
zero-result success, argument boundaries, inclusive ranges, blank records and
unterminated final fragments, retained counters, finite retries, sentinel handling,
and row-major nested iteration. The probe is local and requires no network or
sleep. Invalid numeric input must not emit partial stdout. The tests exercise
incorrect solutions as well as full and partial completion, infinite-loop limits,
learner identity, and repeated validation under concurrent same-UID activity.
Validators compare behavior rather than prescribing one exact implementation.
Catalog checks cover the Lesson 4 prerequisite for fresh and upgraded databases.

## Lesson 6 function libraries and entry points

Functions & Script Organization has five independent tasks and three challenge
tasks. The validator snapshots both files into a protected directory whose name
contains spaces. It syntax-checks each and sources only in a separate unprivileged
Bash process, never in the root validator. A completion marker distinguishes
returning from a function or source operation from terminating the caller.
Checks cover function existence, quiet imports, caller label and working-directory
preservation, repeated calls, arguments, data, errors, and statuses. The library
need not be executable; the application must be.

Apps run from different working directories. After normal behavior checks, only
the protected sibling library copy is replaced with stubs to verify real argument
forwarding, status propagation, helper use, and sibling loading. The original copy
is restored afterward; learner files are not changed. Tests reject hardcoded
workspace imports and duplicated dispatch behavior. Runtime limits and the
same-UID concurrency regression apply to both lab modes. Catalog checks require
Shell Lesson 5 for fresh and upgraded installations.

## Lesson 7 string and collection contracts

Strings, Arrays & Pattern Matching has six independent tasks and three challenge
tasks. Cases use ASCII and the C locale for deterministic length and case rules.
They distinguish first/all replacement, shortest/longest prefix and suffix removal,
empty array elements, absent versus assigned-empty map values, shell patterns versus
literal equality, anchored regexes and literal dots, preserved version digits,
record boundaries, first-seen order, and normalization without trimming or collapse.
Incorrect implementations and late-invalid input are tested alongside partial,
complete, and repeated validation. Protected copies run as learner with the existing
runtime limits and same-UID concurrency regression. Behavioral validation accepts
equivalent Bash implementations. Catalog tests require Lesson 6 on fresh and
upgraded installations. No learner-facing guided solutions are added.

## Lesson 8 — Pipes, Redirection & Data Flow

The six independent exercises cover stream separation, file truncation and quoted paths, current-shell record counts, pipefail, immediate PIPESTATUS capture, and literal here-documents. Three challenge tasks cover byte-preserving tee copies, separate audit logs, and transformed merged streams with append behavior. No guided walkthrough is included.

Validators snapshot submissions and execute them as learner with bounded time/output and the existing per-container process limit. Every case uses a separate learner-owned directory with spaces in its name and seeded output files. Exact stdout, stderr, status, and file bytes are checked; invalid arguments must leave all seeded files unchanged. File checks reject symlinks and oversized outputs.

Regression checks run with concurrent same-UID activity and reject hidden upstream failures, delayed status capture, subshell loop state, dropped blank/unterminated records, unquoted templates, append/overwrite mistakes, merged diagnostic leakage, and newline loss through command substitution. Successful submissions, partial task completion, executable permissions, learner identity, symlink rejection, bounded execution, and repeated validation are also checked.

## Lesson 9 — Finding Files & Processing Text

Six independent tasks cover NUL-delimited file discovery, literal grep and no-match status, TSV field selection, sorted distinct records, service frequencies, and byte-preserving line windows. Three challenge tasks cover regular-file counts, exact severity prefixes, and set intersection. No guided walkthrough is included.

The restricted container fixtures include hidden files, a directory ending in .log, file and directory symlinks, a newline-containing filename, empty trees, unsorted duplicate records, blank fields, and unterminated final records. Checks verify partial and complete solutions and reject newline-based path counting, link traversal, regex interpretation of literals, swallowed no-match statuses, wrong field selection, adjacent-only deduplication, and newline normalization in head output. Validators retain learner execution, protected snapshots, bounded output/time, and per-container process limits. Concurrent same-UID activity, execute permission, submission symlink rejection, and repeatability are tested.

## Lesson 10 — sed & Stream Editing

Six independent exercises cover global literal-scheme substitution, addressed printing, comment and blank removal, captured field rewrites, repeated marker ranges, and token masking. Three challenge tasks cover assignment normalization, literal dynamic replacements, and adjacent-record deduplication without sorting. No guided walkthrough is included.

Regression cases cover multiple matches, exact anchors, empty values, spaces and tabs, unmatched/repeated range markers, replacement ampersands and backslashes, delimiters, and nonadjacent or blank duplicate records. Valid solutions are checked alongside common mistakes. The validator retains protected snapshots, learner execution, bounded output/time, per-container process limits, same-UID concurrency checks, execute permission and symlink checks, and repeatability. All graded records are newline-terminated ASCII without NUL or CR.

## Lesson 11 — awk & Text Reports

Six independent exercises cover TSV field selection, numeric thresholds, statistics with empty/negative input, first-seen grouped totals, original-record annotation, and string normalization. Three challenge tasks cover whole-input validation with guarded END output, two-file lookup including an empty first file, and grouped request reports. No guided walkthrough is included.

Regression cases reject lost empty fields, threshold boundary mistakes, zero-initialized negative maxima, empty-input division, truthiness-based key tracking, rebuilt record spacing, incomplete substitutions, validation output after exit, numeric-prefix coercion, NR==FNR empty-file bugs, missing/empty/zero confusion, and incorrect grouped calculations. Protected snapshots, learner identity, execution bounds, per-container process limits, same-UID concurrency, executable permissions, submission symlink rejection, and repeatability remain covered.

## Lesson 12 — Building Command-Line Tools

Six independent exercises cover getopts flags and values, preserved operands, help/version contracts, bounded repetitions, and stdin/file byte copying. Three challenge tasks cover complete plan validation, subcommand dispatch, and required nonrepeatable options. No guided walkthrough is included.

Cases include clusters, attached values, -- as a delimiter or option value, option-looking operands after the first operand, empty and spaced values, unknown options, missing arguments, rejected numeric forms, invalid overridden values, exact diagnostic streams, empty files, and unterminated byte streams. Regression checks reject common parser errors, partial plans, duplicate required options, and newline loss. Execution remains bounded and runs as learner with protected snapshots and per-container process limits; same-UID concurrency, execute permission, symlink rejection, and repeatability are covered.
