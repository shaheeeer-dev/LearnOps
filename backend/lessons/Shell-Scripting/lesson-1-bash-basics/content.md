## Learning Objectives

- Distinguish the terminal, shell, Bash, and a shell script.
- Create a script with a shebang, a comment, and simple commands.
- Choose the interpreter deliberately instead of relying on a filename extension.
- Run a script using `bash` and by its executable path.
- Diagnose basic path, permission, interpreter, and syntax errors.
- Read a command's exit status and distinguish it from printed output.

## From Commands to Scripts

A shell script stores commands in a text file so you can run them again in a defined order. It can turn a repeated manual procedure into a reproducible operation.

Before automating a procedure, understand the commands and their effects. A script can repeat a mistake as easily as it can repeat a useful task.

This first lesson covers creating and running small scripts. Variables, quoting rules, input arguments, conditions, loops, and functions will build on these foundations in later lessons. You do not need those features to write your first working script.

## Terminal, Shell, and Bash

| Term | Meaning |
| --- | --- |
| Terminal | The text interface through which you enter commands and see output |
| Shell | A program that interprets a command language and launches commands |
| Bash | A particular shell and scripting language, commonly available on Linux |
| Shell script | A text file containing commands for a shell to interpret |
| Linux kernel | The operating-system component that manages processes, memory, and devices; it is not Bash |

The LearnOps terminal runs Bash inside a disposable Linux container. The terminal itself is not the interpreter.

Inspect the Bash version and find its executable:

```bash
bash --version
command -v bash
```

`bash` is available at `/bin/bash` in this lab. The exact version and installation path can differ on another system. `help printf` displays help for Bash's built-in `printf`; `man bash` opens the fuller manual, where `q` exits the pager.

## Bash Is Not the Same Promise as sh

`sh` refers to a shell interface associated with portable shell scripting. On different systems, it can be implemented by different programs. Do not assume that invoking `sh` gives you Bash-specific features.

| Invocation | Interpreter choice |
| --- | --- |
| `bash hello.sh` | Explicitly use Bash to read the file |
| `sh hello.sh` | Explicitly use the system's `sh` implementation |
| `./hello.sh` | Execute the file by path; a valid shebang selects its interpreter on Linux |

A `.sh` suffix is a useful naming convention. It does not choose the interpreter, make the file executable, or guarantee that the contents are valid shell code.

## Write Your First Script

Start in the workspace:

```bash
cd ~/workspace
pwd
nano hello.sh
```

Enter this content, without copying the Markdown backticks:

```bash
#!/bin/bash
# Print a greeting for the learner.
printf '%s\n' 'Hello LearnOps!'
```

In nano, save with `Ctrl+O`, confirm the filename with `Enter`, and exit with `Ctrl+X`.

The script has three parts:

1. **Shebang:** `#!/bin/bash` belongs on the very first line, with no blank line or spaces before it.
2. **Comment:** a line beginning with `#` documents the purpose without running a command.
3. **Command:** `printf` prints the requested message and a newline.

Here, `%s` means “print a string,” and `\n` adds a newline. The single-quoted message is literal text. More detailed formatting and quoting rules come later. Keep `printf`'s format separate from the text you want to print.

`echo` can print a simple message too, but its option and escape handling can vary. Using `printf` gives these exercises predictable output.

### What the shebang does

When Linux directly executes this script, the shebang requests `/bin/bash` as the interpreter. It is not a command to install Bash and does not grant administrator privileges.

You may also encounter:

```bash
#!/usr/bin/env bash
```

That form uses `env` to find Bash through `PATH`. It can accommodate different installation locations, but depends on the environment's command search path. The lab deliberately uses `#!/bin/bash` so interpreter selection is explicit and consistent.

If you run `bash hello.sh`, you have already selected Bash. Bash reads the shebang as a comment; it does not switch to a different interpreter named there.

## Run It Two Ways

### Explicit Bash invocation

```bash
bash hello.sh
```

Expected output:

```text
Hello LearnOps!
```

For this form, the file must be readable. It does not need execute permission because Bash is reading it as input.

### Direct execution

Inspect the permissions and add owner execute permission:

```bash
ls -l hello.sh
chmod u+x hello.sh
./hello.sh
```

`u+x` adds execute permission for the file's owner. In this lab the owner is `learner`; no sudo is required. You do not need to make a script writable or executable by everyone.

`./` means “in the current directory.” If you type only `hello.sh`, the shell normally performs command lookup rather than automatically searching your current directory. A command-not-found error does not necessarily mean the file is absent.

From your home directory, the relative path would be:

```bash
./workspace/hello.sh
```

An absolute path works regardless of the current directory:

```bash
/home/learner/workspace/hello.sh
```

### Running is different from sourcing

`bash hello.sh` runs the file in another Bash process. `./hello.sh` executes it using the file's interpreter selection. By contrast, `source hello.sh` or `. hello.sh` reads commands into your current shell.

Sourcing can change your current directory and shell state. An `exit` inside a sourced file can end the current shell. Use execution, not sourcing, for these exercises. Reusable sourced files belong in the later lesson on functions and script organization.

## Commands, Comments, and Script Structure

Use one command per line while learning. Blank lines can separate related steps. A comment should explain intent or an assumption, not just restate the command.

For example:

```bash
#!/bin/bash
# Display the two stages of this practice session.
printf '%s\n' 'Shell scripting'
printf '%s\n' 'Practice complete'
```

Commands normally execute in sequence, but printing a failure message does not automatically stop a script. Likewise, an earlier command failing does not automatically prevent a later command from running. Later lessons cover deliberate control flow and error handling.

Write scripts as plain text with Unix line endings. Windows CRLF line endings, a byte-order mark before `#!`, or rich-text formatting can break interpreter selection or commands. Configure your editor for plain UTF-8 text without a BOM and LF line endings.

## Check Syntax Before Running

The supplied `report.sh` contains an unmatched quote. Inspect it, then ask Bash to check the syntax:

```bash
cat report.sh
bash -n report.sh
```

`-n` reads the script without executing its commands. A missing closing quote should produce an error. Use `nano report.sh` to repair the quoting so it matches the two-command example above.

Then check and run it:

```bash
bash -n report.sh
bash report.sh
```

A successful syntax check normally prints nothing. It does not prove that files exist, external commands are installed, or the program will perform the intended operation. Execution and checking the result are separate steps.

## Exit Status — Did the Command Succeed?

Every completed command reports an exit status to its caller. Zero conventionally means success. A nonzero value reports another outcome, often an error; the specific meaning depends on the command.

Bash exposes the most recent command's status through the special parameter `$?`:

```bash
./hello.sh
printf '%s\n' "$?"
```

Expect the greeting followed by `0`.

Read the status immediately. If you run `ls` before printing `$?`, you will inspect the status of `ls`, not the script. The status-printing command also has its own exit status.

### Choose an explicit result

Create `status.sh`:

```bash
#!/bin/bash
printf '%s\n' 'Check complete'
exit 7
```

Then run it and immediately save its status:

```bash
chmod u+x status.sh
./status.sh
printf '%s\n' "$?" > status.txt
cat status.txt
```

The script prints `Check complete`, while `status.txt` contains `7`. The number is deliberately chosen for practice; it is not a universal code for a particular failure.

The `>` operator saves output to a file, replacing existing contents. Here it records the status from the preceding script invocation. Redirection is covered in depth in the later data-flow lesson.

An explicit `exit` ends the script's shell with the supplied status. Without it, an ordinary script normally returns the status of its last command. Output and status are independent: a message that sounds successful is not evidence of a zero result.

## Guided Lab Tasks

Work as `learner` in `~/workspace`. The supplied scripts are disposable exercises, not system configuration files.

1. **Create `hello.sh`.** Use `#!/bin/bash` as the first line, include a separate explanatory comment, and print only `Hello LearnOps!` plus a newline. Running it with Bash must exit successfully.
2. **Enable direct execution.** Add owner execute permission and confirm `./hello.sh` gives the same output and exit status.
3. **Repair `report.sh`.** Fix its quoting, pass `bash -n`, and produce exactly `Shell scripting` and `Practice complete` on separate lines with a final newline.
4. **Repair `interpreter.sh`.** Keep its supplied body unchanged, correct only the first line to `#!/bin/bash`, and add execute permission. Direct execution must print `Bash selected` plus a newline and exit successfully.
5. **Create `status.sh`.** Print `Check complete` plus a newline, exit with status `7`, and save that status alone with a newline in `status.txt` immediately after execution.

All scripts must be ordinary files with Unix line endings. They should only print the requested messages and exit: no prompts, background processes, changes to other files, or long-running work. Save status files from the terminal, not from inside the scripts.

Validation checks script contents where specified, execute permissions, actual output, and actual exit status. It runs protected copies as `learner` with a time limit; it never sources your script into the validator. A saved status file alone cannot satisfy a task if the script returns a different result.

## Troubleshoot a Script That Will Not Run

| Symptom | What to inspect |
| --- | --- |
| `hello.sh` is not found, but the file exists | Confirm your directory and use `./hello.sh` or another correct path |
| Direct execution reports permission denied | Check file ownership, execute permission, and directory access |
| Bash reads the script, but direct execution fails | Check execute permission and the first-line interpreter path separately |
| Interpreter cannot be found | Inspect the shebang, installed interpreter path, and line endings |
| Unexpected end of file or unmatched quote | Read the relevant lines and use `bash -n` |
| Script prints the wrong text | Check spelling, line breaks, and extra output; output is compared exactly in this lab |
| A saved exit status looks wrong | Capture `$?` immediately after the intended command |
| The terminal closes unexpectedly | Check whether a file containing `exit` was sourced rather than executed |

Do not solve startup problems by adding sudo or broad permissions without understanding the cause. Read an unfamiliar script before running it; a shebang or `.sh` suffix is not a safety guarantee.

## Independent Challenge

Prepare a small maintenance script set in a fresh lab:

- Create a two-line readiness script with a comment and direct execution.
- Repair the supplied audit script's interpreter and quoting.
- Create a review script with a deliberate nonzero result and capture that result.

The challenge uses different messages, filenames, and an exit status of `3`. Follow its exact task requirements instead of copying the standard lab answers unchanged.

## Quick Reference

```bash
bash --version                  # Inspect Bash
command -v bash                 # Find the command
help printf                     # Read Bash builtin help
nano hello.sh                   # Create or edit a script
cat hello.sh                    # Inspect it before running
bash -n hello.sh                # Check syntax without execution
bash hello.sh                   # Run explicitly with Bash
chmod u+x hello.sh              # Add owner execute permission
./hello.sh                      # Execute a path in the current directory
printf '%s\n' "$?"              # Inspect the preceding command's status
```

Next: **Variables, Quoting & Expansion** — store values and learn how Bash turns your command text into arguments.

## Further Reading

- [Bash manual — shell scripts](https://www.gnu.org/software/bash/manual/html_node/Shell-Scripts.html)
- [Bash manual — invoking Bash](https://www.gnu.org/software/bash/manual/html_node/Invoking-Bash.html)
- [Bash manual — exit status](https://www.gnu.org/software/bash/manual/html_node/Exit-Status.html)
