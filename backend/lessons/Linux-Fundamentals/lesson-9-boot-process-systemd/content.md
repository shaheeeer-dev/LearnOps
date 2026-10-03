## Learning Objectives

- Trace the responsibilities of firmware, the boot loader, the kernel, initramfs, and PID 1.
- Recognize systemd units, targets, and dependency relationships.
- Distinguish current service state from boot enablement and masking.
- Read and repair a service unit, then create a drop-in override.
- Investigate service failures and boot delays using the right evidence.
- Use real systemd tools against an offline filesystem without confusing static checks with a running service.

## From Power-On to a Running System

A running Linux system is the result of several components handing control to one another. A typical machine follows this sequence:

| Stage | Responsibility | Useful question when boot fails |
| --- | --- | --- |
| Firmware — BIOS or UEFI | Initialize hardware and choose a boot entry | Can the machine find the expected boot device? |
| Boot loader — for example GRUB | Select and load the kernel and usually an initramfs | Is the intended kernel entry available? |
| Linux kernel | Initialize core hardware support and start userspace | Does the kernel start, or does it panic first? |
| Early userspace — initramfs | Make the real root filesystem accessible | Are storage drivers, encryption support, and the root device available? |
| System manager — commonly systemd | Manage services and other system resources as PID 1 | Which unit failed, and what does its error say? |
| Boot target | Group the units needed for the selected operating state | Is the machine configured for the intended text or graphical environment? |

This is a common path, not a requirement that every Linux system use GRUB, an initramfs, or systemd. UEFI can also load a suitably prepared kernel directly. An initramfs is early userspace, not a second kernel or the permanent root filesystem.

Once the real root filesystem is ready, the system manager brings up the remaining system. Independent jobs can run in parallel; boot is not simply a numbered list of services started one at a time.

Read the installed kernel command line with:

```bash
cat /proc/cmdline
```

On a container this describes the shared kernel's boot parameters, not an independent boot performed by the container. Do not infer a container's service manager from that file.

## Identify PID 1 Before Using systemctl

Lesson 8 introduced PID and PPID. PID 1 has a special role as the first process in its PID namespace. On many full Linux installations, it is systemd. In a container, it can be the application or a shell.

```bash
ps -p 1 -o pid,comm,args
```

The LearnOps browser lab starts with a shell as PID 1. Installing `systemctl` does not turn that shell into a systemd manager. Commands such as `systemctl start` and `systemctl status` require access to the appropriate running manager.

### What you will practice here

This lesson supplies real `systemctl` and `systemd-analyze` binaries and a small filesystem tree at:

```text
~/workspace/system-root/
```

You will edit unit files and manage enablement inside that tree using `--root`. These are real offline systemd operations used when preparing filesystem images. The fixture has enough files for this exercise; it is **not a complete or bootable operating system**.

No service is started and no boot is performed. Do not use `sudo`, `--now`, `start`, `isolate`, or `reboot` in the browser exercise. Later sections label commands that require a separate, booted systemd machine.

## Units and Targets

A **unit** is a resource managed by systemd. The filename suffix identifies its type.

| Type | Example | Purpose |
| --- | --- | --- |
| Service | `example.service` | Manage a process or a task |
| Target | `multi-user.target` | Group related units and establish synchronization points |
| Socket | `example.socket` | Listen on a socket and potentially activate a service |
| Timer | `example.timer` | Schedule activation of another unit |
| Mount | `data.mount` | Manage a filesystem mount |
| Device | A generated `.device` unit | Represent a device known to systemd |

On a live systemd machine, compare:

```bash
systemctl list-units --type=service --all
systemctl list-unit-files --type=service
```

The first lists service units known to the running manager; the second lists installed unit files and their enablement states. Neither is a list of every process on the machine.

Common targets include:

- `multi-user.target`: the normal multi-user, non-graphical environment.
- `graphical.target`: adds the graphical login environment to multi-user operation.
- `rescue.target`: a recovery environment with basic system initialization.
- `emergency.target`: a more minimal recovery environment; do not assume normal mounts or networking are available.

`default.target` selects the normal boot goal. On a full installation, `systemctl get-default` reads that selection. Changing it with `set-default` affects future boot selection; it does not immediately switch the current operating state. The separate `isolate` operation can stop units and terminate sessions, so it belongs in a deliberate recovery procedure with console access.

Older SysV init systems used numbered runlevels. systemd targets are dependency groups with more flexibility; runlevel names may exist as compatibility aliases.

## Read a Service Unit

Here is the desired worker unit for the standard lab:

```ini
[Unit]
Description=LearnOps practice worker
After=network.target

[Service]
Type=simple
User=learner
ExecStart=/usr/bin/sleep 7200
Restart=on-failure

[Install]
WantedBy=multi-user.target
```

`sleep` is an intentionally harmless stand-in for an application. The unit describes how a manager would launch it; writing this file does not launch anything.

| Setting | Meaning |
| --- | --- |
| `[Unit]` | General description and relationships |
| `After=network.target` | Ordering relative to that target if both participate in startup |
| `Type=simple` | The process launched by `ExecStart` is the main service process; application readiness is not established by this alone |
| `User=learner` | Run the process as that account on the destination system |
| `ExecStart=` | Executable and arguments for starting the service |
| `Restart=on-failure` | Request a restart after qualifying failures, subject to rate limits |
| `[Install]` | Instructions used when enabling the unit |
| `WantedBy=multi-user.target` | Enablement creates a link that lets this target pull in the service |

Other service types include `oneshot` for work expected to finish and `notify` for applications that explicitly report readiness. Select the type that matches the program. `ExecStart` is not a shell command line: shell pipelines and redirection do not automatically work there.

A restart policy does not enable a service at boot and is not a cure for a wrong command path. An intentional `systemctl stop` does not get undone merely because `Restart=on-failure` is configured.

### Ordering is different from dependency

`After=` and `Before=` order jobs. `Wants=` pulls in another unit with a weaker relationship. `Requires=` expresses a stronger dependency; combine it with appropriate ordering when successful startup of the dependency is required.

`After=network.target` alone does not start that target or prove network connectivity. Applications that genuinely need configured networking may use a dependency on `network-online.target` and the relevant wait-online implementation. Even that does not guarantee an external API is reachable forever; applications still need sensible retry behavior.

## Runtime State, Enablement, and Masking

Keep three questions separate:

1. Is the unit definition usable?
2. Is it configured to be pulled in at boot or by another unit?
3. Is it running successfully now?

On a **live systemd machine**, with a real unit named `example.service`:

| Command | Effect or information |
| --- | --- |
| `systemctl status example.service` | Current/recent runtime state and diagnostic context |
| `sudo systemctl start example.service` | Request a start now |
| `sudo systemctl stop example.service` | Request a stop now |
| `sudo systemctl restart example.service` | Stop and start the service |
| `sudo systemctl enable example.service` | Create enablement links |
| `sudo systemctl disable example.service` | Remove enablement links |
| `sudo systemctl enable --now example.service` | Enable and also start now |
| `systemctl is-enabled example.service` | Read enablement state |
| `sudo systemctl mask example.service` | Block activation by making its unit resolve to `/dev/null` |
| `sudo systemctl unmask example.service` | Remove the mask |

An enabled unit can be failed. A disabled unit can be active, manually started, or activated by another unit. A static unit has no normal enablement instructions and may be started through dependencies. Disabling is not an activation ban.

Masking without `--now` does not stop a service that is already running. Masking a unit that has a local administrator file at the mask path can fail because the path is occupied; inspect it rather than deleting custom configuration blindly.

## Guided Practice — Prepare the Offline Root

Set the variable in each new terminal session:

```bash
ROOT="$HOME/workspace/system-root"
ls "$ROOT/etc/systemd/system"
ls "$ROOT/usr/lib/systemd/system"
systemctl --root="$ROOT" list-unit-files --type=service
systemctl --root="$ROOT" get-default
```

The root initially has a broken local worker unit, an enabled retired service, an unmasked debug service, a reporter vendor unit, and `graphical.target` as its default. The original keeper service is enabled. Supplied units and the executable under `usr/` are fixtures: keep them unchanged.

All paths passed to the editor include `$ROOT`. Paths **inside** a unit, such as `/usr/bin/sleep`, refer to the destination system's filesystem; do not put your workspace path inside `ExecStart`.

### 1. Repair the worker definition

```bash
nano "$ROOT/etc/systemd/system/learnops-worker.service"
```

Use the worker example above. Fix the user, executable, duration, restart policy, and install target, retaining `After=network.target`. For this exercise, keep the unit limited to the shown settings and an optional description; do not add additional overrides or execution directives.

Verify it with the real systemd parser:

```bash
systemd-analyze --root="$ROOT" --man=no --generators=no verify learnops-worker.service
```

`--man=no` skips manual-page checks; `--generators=no` prevents generator execution for this small fixture. A successful check normally produces no output. A missing executable or malformed setting should be investigated, not silenced.

Verification does not start the service or prove that a full operating system has the required users, libraries, permissions, and application configuration. Those require runtime testing on the destination.

### 2. Enable the worker

```bash
systemctl --root="$ROOT" enable learnops-worker.service
systemctl --root="$ROOT" is-enabled learnops-worker.service
ls -l "$ROOT/etc/systemd/system/multi-user.target.wants/"
```

Expect `enabled`. Inspect the new symlink and explain how it relates to `WantedBy`. The link may use an absolute path intended for the destination root; that is normal even if ordinary host-side tools treat it as dangling.

### 3. Disable the retired service

```bash
systemctl --root="$ROOT" disable learnops-retired.service
systemctl --root="$ROOT" is-enabled learnops-retired.service
```

Expect `disabled`. `is-enabled` returns a nonzero exit status for that state; it is an observation, not evidence that the disable command failed. Preserve the vendor unit under `usr/lib/systemd/system`.

### 4. Mask the debug service

```bash
systemctl --root="$ROOT" mask learnops-debug.service
systemctl --root="$ROOT" is-enabled learnops-debug.service
readlink "$ROOT/etc/systemd/system/learnops-debug.service"
```

Expect `masked` and `/dev/null`. Keep its vendor file intact. Removing the vendor file is not the same as masking a unit.

### 5. Select the default target

```bash
systemctl --root="$ROOT" set-default multi-user.target
systemctl --root="$ROOT" get-default
```

Expect `multi-user.target`. This changes the offline root's configuration only; it neither boots that root nor changes the browser container's operating state.

### 6. Override the reporter without editing the vendor file

Administrator units usually live under `/etc/systemd/system`; package-provided units normally live under `/usr/lib/systemd/system` or `/lib/systemd/system`. Administrator files take precedence. Use a drop-in to express a small change without replacing the entire vendor unit.

Inspect the supplied reporter, then create its override:

```bash
cat "$ROOT/usr/lib/systemd/system/learnops-reporter.service"
mkdir -p "$ROOT/etc/systemd/system/learnops-reporter.service.d"
nano "$ROOT/etc/systemd/system/learnops-reporter.service.d/override.conf"
```

For this exercise, put only these settings in the drop-in:

```ini
[Service]
ExecStart=
ExecStart=/usr/bin/sleep 900
Restart=on-failure
```

The empty assignment clears the inherited start command before supplying the new one. Without it, the simple service would have multiple start commands and verification should fail.

```bash
systemd-analyze --root="$ROOT" --man=no --generators=no verify learnops-reporter.service
```

Keep the original vendor unit unchanged and create only this one drop-in. Submit the lab once all required states are in place. The validator inspects the files, enablement states, and systemd verification results; it does not award credit for a typed command or a saved success message.

## Apply Unit Changes on a Live System

This section is for a separate machine that is actually running systemd. It is not part of the offline browser lab.

For a service you administer, inspect the unit and use a drop-in:

```bash
systemctl cat example.service
sudo systemctl edit example.service
sudo systemctl daemon-reload
sudo systemctl restart example.service
systemctl status example.service --no-pager
```

Review the impact of restarting before doing so. `daemon-reload` makes the manager reread unit definitions; it does not restart the application. `systemctl reload example.service` asks an application to reload its own configuration and only works when that service supports it.

Use `systemctl show example.service -p FragmentPath -p DropInPaths -p ExecStart` to inspect effective properties on the live manager. More than one drop-in may exist, so reading just the base unit is not always enough.

## Troubleshoot Services and Boot Delays

On a live systemd machine, start with evidence:

```bash
systemctl --failed
systemctl status example.service --no-pager -l
journalctl -u example.service -b --no-pager -n 50
```

Journal access may require elevated permissions. `-b` selects the current boot; `-b -1` selects the previous boot if those records were retained. Read the first useful error, not just the final message that a service failed.

| Symptom | Investigation |
| --- | --- |
| Unit not found | Check the name, file location, package installation, and manager reload |
| Executable cannot start | Check `ExecStart`, executable permissions, interpreter, and required libraries |
| User-related start failure | Check that the configured account exists and has access to required paths |
| Starts manually, absent after boot | Inspect enablement links and the target that pulls it in |
| Disabled unit still starts | Inspect dependencies, sockets, timers, and manual starts |
| Unit is masked | Inspect the mask and why it was created before removing it |
| Repeated failures or start-limit reached | Fix the underlying problem before clearing failed state and retrying |
| Change appears ignored | Inspect all drop-ins, reload unit definitions, and restart only when appropriate |

`systemctl reset-failed example.service` clears recorded failure and rate-limit state; it does not repair a command or configuration.

For boot timing:

```bash
systemd-analyze time
systemd-analyze blame
systemd-analyze critical-chain
```

Treat these as clues. Boot work can overlap, and a unit may wait for a dependency. The longest duration is not automatically the root cause; `Type=simple` startup does not measure full application readiness. Compare timing with dependencies and journal evidence before changing services.

If failure occurs before systemd starts on the real root, service commands may not be available. Locate the failed boot stage before changing application units. Detailed recovery and log administration are separate topics.

## Quick Reference

| Goal | Browser lab — offline root | Live systemd machine |
| --- | --- | --- |
| Inspect PID 1 | `ps -p 1 -o pid,comm,args` | Same |
| Verify unit syntax and dependencies | `systemd-analyze --root="$ROOT" --man=no --generators=no verify UNIT` | `systemd-analyze verify /path/to/UNIT` |
| Enable a unit | `systemctl --root="$ROOT" enable UNIT` | `sudo systemctl enable UNIT` |
| Disable a unit | `systemctl --root="$ROOT" disable UNIT` | `sudo systemctl disable UNIT` |
| Block activation | `systemctl --root="$ROOT" mask UNIT` | `sudo systemctl mask UNIT` |
| Read enablement | `systemctl --root="$ROOT" is-enabled UNIT` | `systemctl is-enabled UNIT` |
| Select boot target | `systemctl --root="$ROOT" set-default TARGET` | `sudo systemctl set-default TARGET` |
| Start, stop, or inspect runtime | Not available in this exercise | `systemctl status UNIT`; authorized `start`/`stop` actions |

Replace `UNIT` and `TARGET` with real names. Keep the distinction between a unit's definition, its activation configuration, and its runtime behavior when moving on to the challenge.

## Further Reading

- [Ubuntu — bootup](https://manpages.ubuntu.com/manpages/noble/man7/bootup.7.html)
- [systemctl command reference](https://manpages.debian.org/bookworm/systemd/systemctl.1.en.html)
- [Service unit configuration](https://manpages.debian.org/bookworm/systemd/systemd.service.5.en.html)
- [Unit dependencies and drop-ins](https://manpages.debian.org/bookworm/systemd/systemd.unit.5.en.html)
- [Special systemd targets](https://manpages.debian.org/bookworm/systemd/systemd.special.7.en.html)
- [Ubuntu — systemd-analyze](https://manpages.ubuntu.com/manpages/noble/man1/systemd-analyze.1.html)
