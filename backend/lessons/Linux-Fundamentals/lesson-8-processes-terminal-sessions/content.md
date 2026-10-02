## Learning Objectives

- Explain process IDs, parent processes, process states, and zombies.
- Inspect processes using `ps`, `top`, `pgrep`, and `pstree`.
- Send appropriate signals with `kill` and `pkill`.
- Manage foreground, background, and stopped jobs with `jobs`, `fg`, and `bg`.
- Set and adjust niceness using `nice` and `renice`.
- Use `nohup` and `tmux` for work that should survive a terminal disconnect.

## Programs, Processes, and Parents

A **program** is executable code stored on disk. A **process** is a running instance of a program, with its own identity, memory, open files, and execution state. Running the same program twice creates separate processes.

Each process has a **PID** (process ID). Its **PPID** identifies its parent. Your shell usually creates a child when you run an external command. A child can create further children, forming a process tree.

```bash
echo $$                       # This Bash shell's PID
ps -p $$ -o pid,ppid,user,stat,args
pstree -p                     # Process hierarchy with PIDs
```

PIDs are temporary and can be reused after processes exit. Inspect the current identity before acting on an old PID. Containers have their own process namespace: PID 1 inside this lab is not necessarily the host's init system.

When a parent exits, remaining children may be adopted by a subreaper or the namespace's init process. Backgrounding a command does not turn it into a managed service; service supervision is covered in the next lesson.

## Inspecting Processes

`ps` produces a snapshot. Choose fields that answer your question:

```bash
ps -ef
ps -u learner -o pid,ppid,stat,ni,comm
ps -p 1234 -o pid,ppid,stat,ni,args
```

Replace `1234` with a real PID from your system. `comm` is the command name; `args` includes its command-line arguments. `NI` is the niceness value.

The exercises provide harmless copies of `sleep` with names such as `lo-observer`. They wait quietly rather than consuming CPU:

```bash
pgrep -a -u learner -x lo-observer
ps -C lo-observer -o pid,ppid,stat,args
ps -C lo-observer -o pid=,ppid= > ~/workspace/process-ids.txt
```

The trailing `=` suppresses each column heading, making the last command suitable for saving a PID/PPID pair. Actual numbers vary every time you start a lab.

`pgrep` finds processes; `-u` narrows by effective owner, `-x` requires an exact name match, and `-a` displays the command line. Use `-f` only when you intentionally want to match the full command line. A broad pattern can match several unrelated processes.

`top` refreshes its display while it runs:

```bash
top
top -u learner
top -b -n 1                   # One batch-mode snapshot
```

Press `q` to leave interactive `top`; `P` sorts by CPU usage and `M` by memory on the supplied procps version. A sleeping process may be working correctly despite showing almost no CPU usage.

## Reading Process States

The first character in `ps`'s `STAT` field describes the main state:

| State | Meaning |
| --- | --- |
| `R` | Running or ready to run |
| `S` | Interruptible sleep, waiting for an event |
| `D` | Uninterruptible sleep, commonly waiting for kernel I/O |
| `T` | Stopped, for example by a stop signal |
| `Z` | Zombie: exited but not yet collected by its parent |

Additional characters carry extra information. For example, `+` identifies a foreground process group and `N` indicates increased niceness. `S` does not mean broken, and `T` does not mean terminated.

A **zombie** has already exited. Its small process-table entry remains until its parent collects the exit status. Sending `SIGKILL` to the zombie will not make the parent collect it. Inspect its PPID and investigate the parent instead of repeatedly killing the dead child.

A process in `D` may not respond immediately even to a pending kill signal; investigate the underlying wait. Do not assume every delay is solved by a stronger signal.

## Signals: Request, Stop, Continue, Terminate

A signal notifies a process of an event. `kill` sends a signal; despite its name, not every signal terminates the target.

| Signal | Purpose | Can the process handle or ignore it? |
| --- | --- | --- |
| `TERM` | Request termination; permits application cleanup | Yes |
| `INT` | Interrupt, normally sent by Ctrl+C | Yes |
| `TSTP` | Terminal stop request, normally sent by Ctrl+Z | Yes |
| `STOP` | Stop execution unconditionally | No |
| `CONT` | Continue a stopped process | Resumes it; a handler may also run |
| `HUP` | Terminal hangup; some programs use it for reload | Application-dependent |
| `KILL` | Terminate without application cleanup | No |

```bash
kill -TERM 1234
kill -STOP 1234
kill -CONT 1234
```

These illustrate separate actions on a PID you have inspected, not a sequence to run blindly. `kill PID` defaults to `TERM`. Start with a normal termination request, allow time to finish, and inspect again before considering `KILL`.

Use exact matching when selecting by name:

```bash
pgrep -a -u learner -x lo-retired
pkill -TERM -u learner -x lo-retired
```

Preview with `pgrep` using the same selectors as `pkill`. Exact names can still match multiple instances. You can generally signal your own processes; other users' processes require appropriate permissions. The lab's supplied workers belong to `learner`, so these exercises need no sudo.

`kill -0 PID` checks whether a target exists and can be signalled without sending a signal. It is not a health check and can succeed for a zombie.

## Foreground, Background, and Stopped Jobs

A Bash **job** is a command or pipeline tracked by one shell. Its job number, such as `%1`, is different from a PID. The foreground job receives normal terminal input; background jobs let the shell accept another command.

In an interactive terminal:

```bash
sleep 300 &
jobs -l
```

`&` starts the command in the background. The shell prints a job number and PID. `jobs -l` includes the PIDs of jobs known to **that shell**. It does not list every process on the machine.

```bash
fg %1
```

Use the job number shown by your own `jobs` output. While the command is in the foreground, press **Ctrl+Z** to stop it and return to the prompt. Then:

```bash
jobs -l
bg %1
jobs -l
fg %1
```

`bg` resumes a stopped job in the background. `fg` brings it to the foreground and resumes it if needed. Press **Ctrl+C** to interrupt this practice sleep when finished.

A background program that tries to read from the terminal can be stopped with `SIGTTIN`. Redirect its input or bring it into the foreground. Backgrounding is not the same as disconnect protection.

The workers created during lab setup are not jobs of your browser shell. Use their PIDs and signals; `fg` or `bg` cannot adopt arbitrary processes from another shell. Commands you launch with `&` in the browser terminal do appear in its job table.

## Scheduling Priority with `nice` and `renice`

For normal Linux scheduling, niceness influences relative CPU scheduling weight under contention. The usual range is **-20 to 19**: a larger number gives the process less favorable CPU scheduling. It is not a fixed CPU limit or a promise about completion time.

```bash
nice -n 5 /opt/process-lab/lo-nice 7200 &
echo $! > ~/workspace/nice.pid
ps -p "$(cat ~/workspace/nice.pid)" -o pid,ni,stat,args
```

`nice -n 5` adds 5 to the inherited niceness; the lab shell starts at 0, so this creates a value of 5. `$!` is the PID of the most recently started background command. Save it immediately after launching the intended command.

For an existing process:

```bash
pgrep -a -u learner -x lo-batch
renice -n 10 -p 1234
```

On the supplied util-linux version, with its default environment, this sets PID 1234's niceness to 10. Some implementations or environment settings differ, so consult the local manual. Inspect the result with `ps -o ni`.

An ordinary user can usually increase the niceness of their own process, but cannot undo it by lowering the number without a suitable privilege or resource limit. If you set a lab worker above the requested value, restart the lab rather than expecting `renice` to raise its priority. No extra scheduling capabilities are enabled here.

## `nohup`: Surviving a Hangup

`nohup` starts a command with `SIGHUP` ignored. It does not itself background the command; use `&` when that is what you need.

```bash
nohup /opt/process-lab/lo-detached 7200 > ~/workspace/detached.log 2>&1 < /dev/null &
echo $! > ~/workspace/detached.pid
```

| Part | Effect |
| --- | --- |
| `nohup` | Start with hangup ignored |
| `> detached.log` | Send standard output to a file |
| `2>&1` | Send standard error to the same destination as standard output |
| `< /dev/null` | Avoid waiting for terminal input |
| `&` | Launch in the background |

Redirection order matters: `> file 2>&1` first opens the file and then connects error output to it. A process can still exit on its own, receive other signals, or be stopped by the host. `nohup` does not survive a reboot, container deletion, or LearnOps' lab timeout.

An output file alone is not proof that the command is alive. Inspect the saved PID, command line, and state. The practice command sleeps, so an empty log is normal.

## `tmux`: Persistent Terminal Sessions

`tmux` keeps terminal sessions on the machine while clients attach or detach. It is useful when you want to return to an interactive program rather than merely leave a command running.

```bash
tmux new-session -s study
```

You are now in a shell inside tmux. Start a command there. To detach, press **Ctrl+B**, release both keys, then press **D**. This leaves the session running.

```bash
tmux ls
tmux attach-session -t study
```

To create a session that starts detached with one command:

```bash
tmux new-session -d -s study 'exec /opt/process-lab/lo-session 7200'
```

Use this as an alternative to creating `study` interactively, not after another session with the same name already exists. Here `exec` replaces the pane's shell with the command; the session ends when that sole pane's command exits. Detach with the prefix keys rather than Ctrl+C if you want to keep it running.

Common default keys inside tmux:

| Keys | Action |
| --- | --- |
| Ctrl+B, then D | Detach |
| Ctrl+B, then C | Create a window |
| Ctrl+B, then N | Move to the next window |
| Ctrl+B, then `%` | Split side by side |
| Ctrl+B, then `"` | Split top and bottom |

```bash
tmux kill-session -t study
```

This destroys the selected session; it is not the same as detaching. Sessions belong to the user running the tmux server. Like `nohup`, tmux cannot preserve a session after its container is removed or its server stops.

## Common Mistakes

| Mistake | Correction |
| --- | --- |
| Treating a PID as permanent | Inspect the current process before acting |
| Using `kill -9` first | Request termination with TERM and verify the result |
| Killing a stopped process just to resume it | Use CONT, or `bg`/`fg` for a job of the current shell |
| Expecting `jobs` to show setup workers | Use `ps`/`pgrep`; job tables are shell-local |
| Treating every sleeping process as unhealthy | Check its purpose, state, and resource use |
| Trying to kill a zombie repeatedly | Inspect its parent and reaping behavior |
| Increasing niceness to increase priority | Larger nice values give less favorable scheduling |
| Using `&` alone for disconnect protection | Choose nohup with redirected streams or tmux |
| Exiting the only tmux shell to detach | Use the detach keys to keep the session alive |

## Quick Reference

```bash
ps -ef                            # Process snapshot
ps -p PID -o pid,ppid,stat,ni,args
pgrep -a -u learner -x NAME        # Inspect exact-name matches
pstree -p                         # Parent/child hierarchy
top                               # Interactive resource display; q quits
kill -TERM PID                    # Request termination
kill -STOP PID                    # Stop execution
kill -CONT PID                    # Resume execution
jobs -l                           # Jobs in this shell
bg %1                             # Resume a shell job in background
fg %1                             # Bring a shell job to foreground
nice -n 5 COMMAND                 # Start with increased niceness
renice -n 10 -p PID                # Set niceness on this lab's Linux tools
nohup COMMAND > output.log 2>&1 < /dev/null &
tmux new-session -s NAME
tmux attach-session -t NAME
```

Further reference: [process inspection](https://man7.org/linux/man-pages/man1/ps.1.html), [process matching and signals](https://man7.org/linux/man-pages/man1/pgrep.1.html), [Bash job control](https://www.gnu.org/software/bash/manual/html_node/Job-Control-Basics.html), [renice](https://man7.org/linux/man-pages/man1/renice.1.html), and [tmux](https://github.com/tmux/tmux/wiki/Getting-Started).
