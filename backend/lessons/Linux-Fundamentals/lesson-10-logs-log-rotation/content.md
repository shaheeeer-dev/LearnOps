## Learning Objectives

- Locate useful evidence in application logs, system logs, and the systemd journal.
- Read, search, and follow current and compressed log files.
- Filter journal entries by service, severity, boot, and time range.
- Explain persistent and volatile journal storage and retention.
- Configure logrotate, test its policy, and inspect the resulting files.
- Preserve evidence while investigating missing logs or disk usage.

## What a Log Can Tell You

A log is a record of events reported by a component. Useful entries often include a timestamp, a severity, a source, and a message. Applications may also include a request ID, job ID, user identifier, or other context.

For example, this synthetic application record says more than “something failed”:

```text
2026-01-15T09:58:00Z ERROR request=r42 database-timeout
```

The timestamp is UTC (`Z`), the level is `ERROR`, the request is `r42`, and the application reported a database timeout. It does not prove why the database timed out. Investigate related events before deciding on a fix.

A severity label is assigned by the producer. An informational entry may explain a failure better than the final error message. Read a narrow set of relevant entries first, then expand the context when needed.

## Find the Logging Destination

Linux does not put every event into one universal log file. An application can write its own text files, send messages through syslog, or write to standard output and standard error for another component to collect.

| Source | Common place to investigate |
| --- | --- |
| A systemd-managed service | Its unit journal; also check the application's configured files |
| General system messages | The journal, and possibly `/var/log/syslog` or `/var/log/messages` |
| Authentication events | The journal, and possibly `/var/log/auth.log` or `/var/log/secure` |
| Package operations | Distribution-specific package-manager logs |
| Web or application requests | Application configuration, its log directory, or its container logging destination |
| Kernel events | Kernel journal entries; `dmesg` when access is permitted |

These filenames depend on the distribution and installed logging services. A system may use journald without writing traditional syslog files. A container may send application output to the container runtime instead of keeping it under `/var/log`.

Inspect the source before searching random files:

```bash
ls -lh /var/log
```

On a full system, permissions can restrict log access. Use authorized access rather than making sensitive logs world-readable. Logs may contain tokens, internal addresses, or personal data; redact them before sharing excerpts.

### Where syslog and rsyslog fit

Syslog messages have a **facility** (a source category such as auth or daemon) and a severity. A daemon such as rsyslog can route them to files or forward them to another logging system. Its configuration commonly starts at `/etc/rsyslog.conf` and includes files under `/etc/rsyslog.d/`.

Journald and rsyslog can coexist, but forwarding and file destinations depend on the installation. Finding an empty `/var/log/syslog` is not enough to conclude that logging is broken.

On a host with a working syslog receiver, a small test message can help trace routing:

```bash
logger -t learnops-check -p user.notice 'logging-path-check'
```

Then search the configured destination for the tag and message. This is a live-host example: the browser exercise has no syslog receiver. Do not expect `logger` there to append to the supplied offline journal.

## Read and Search Text Logs

Use tools from the earlier file lessons:

```bash
less /path/to/application.log
tail -n 50 /path/to/application.log
grep -n 'request=r42' /path/to/application.log
grep -C 2 'database-timeout' /path/to/application.log
```

In `less`, `/pattern` searches forward, `n` finds the next match, and `q` exits. `grep -C 2` includes two surrounding lines on each side. Line numbers and context are helpful for investigation, but leave them out when an exercise asks you to save exact matching records.

Avoid searching for the word “error” without understanding the format. A message could say `INFO previous-error-cleared`. In this lesson's supplied text format, the second whitespace-separated field is the level; `grep ' ERROR '` selects the intended records.

### Read compressed archives

Rotation can move yesterday's evidence into an archive:

```bash
zcat /path/to/application.log.1.gz
zgrep 'request=r42' /path/to/application.log.1.gz
zcat /path/to/application.log.1.gz | less
```

These commands leave the archive intact. Searching multiple files with grep-like tools can add filename prefixes; account for that if you are saving machine-readable output.

### Follow a log across rotation

```bash
tail -f /path/to/application.log
tail -F /path/to/application.log
```

`-f` normally follows the open file descriptor. If that file is renamed, it can keep following the old file. `-F` follows the filename with retry, allowing it to reopen a replacement file. Stop following with `Ctrl+C`.

A reader reopening the new file does not make the application reopen its own output file. The writer's behavior is a separate part of rotation.

## The systemd Journal

The journal stores structured records in a binary format. Use `journalctl` to query it; `cat` and ordinary `grep` are not substitutes for reading a binary journal file.

On a **live systemd machine**:

```bash
journalctl -u example.service -b --no-pager -n 50
journalctl -u example.service --since '2026-01-15 10:00:00 UTC' --until '2026-01-15 10:10:00 UTC'
journalctl -k -b
journalctl --list-boots
journalctl -b -1
journalctl -f -u example.service
```

Replace the example service and dates with the incident you are investigating. `-u` selects a unit, `-k` selects kernel messages, `-b` selects a boot, `-n` limits recent entries, and `-f` follows new entries. The previous boot is only available if its records were retained and you can read them.

Explicit time zones help when comparing systems. `--utc` controls displayed timestamps; an explicit `UTC` in the time filter removes ambiguity about how the input time is interpreted.

### Filter by severity

Journal priorities use numbers from most to least severe:

| Number | Name |
| --- | --- |
| 0 | emerg |
| 1 | alert |
| 2 | crit |
| 3 | err |
| 4 | warning |
| 5 | notice |
| 6 | info |
| 7 | debug |

`journalctl -p warning` includes warning **and more severe** priorities: 0 through 4. It does not mean “only warning” and does not search for the word warning in the message.

Filters such as unit, time window, and priority combine to narrow the result. Keep the time window broad enough to include the events leading up to a failure, then inspect lower-priority context if necessary.

For readable timestamped output use `-o short-iso`; for messages alone use `-o cat`. Message-only output is useful for this lab's exact-answer files, but timestamps and source fields are valuable when preserving incident evidence.

## Journal Storage and Retention

Journald commonly uses `/run/log/journal` for volatile storage and `/var/log/journal` for persistent storage. Its `Storage=` setting determines the policy. With `auto`, persistent storage depends on the persistent journal directory being available; inspect the actual configuration rather than assuming previous boots will survive.

On an administered system, settings belong in the appropriate journald configuration or drop-in. Options such as `SystemMaxUse` and `RuntimeMaxUse` control storage budgets. Changes need the documented service/configuration workflow for that system.

On a live host, inspect disk usage before considering cleanup:

```bash
journalctl --disk-usage
```

Journal vacuum operations remove archived journal files according to a time or size budget. They do not directly remove entries from the active journal file. Retention changes can permanently remove evidence, so follow the system's retention requirements and preserve the incident data first.

Text-file rotation and journal retention are different mechanisms. Do not point logrotate at binary `.journal` files or manually truncate them.

## How Text Log Rotation Works

A common rename-and-create cycle is:

1. Rename the current log to an archive name.
2. Create a new active file with the intended owner and permissions.
3. Ask the application to reopen its log if it keeps an open descriptor.
4. Compress older archives and expire those beyond the retention policy.

Many applications document a reload or signal for reopening logs. Do not guess a signal or send it to unrelated processes. A process can keep writing to the renamed file until it reopens its output.

`copytruncate` uses a different approach: copy the current file and truncate the original in place. It can be useful for a writer that cannot reopen its log, but records can be lost between the copy and truncate operations. The browser exercises use rename-and-create rotation with no live writer.

## Understand a logrotate Policy

System-wide configuration commonly lives in `/etc/logrotate.conf` with application policies under `/etc/logrotate.d/`. A timer or cron job invokes the tool; a `daily` directive does not start a scheduler.

The standard lab uses a separate configuration and state file in your workspace:

```text
/home/learner/workspace/logs/app.log {
    daily
    rotate 3
    compress
    delaycompress
    missingok
    notifempty
    create 0640 learner learner
}
```

| Directive | Effect |
| --- | --- |
| `daily` | Make a time-based rotation eligible daily when the tool is invoked |
| `rotate 3` | Retain up to three rotated generations |
| `compress` | Compress rotated files, using gzip by default |
| `delaycompress` | Leave the newest archive uncompressed until the next rotation |
| `missingok` | Do not treat a missing log as an error |
| `notifempty` | Skip an empty log |
| `create 0640 learner learner` | Create the replacement file with the requested mode, user, and group |

`nodelaycompress` explicitly requests immediate compression when `compress` is enabled. `size` is a size-based eligibility rule; it is not a background watcher. Combining time and size rules requires care: `size`, `minsize`, and `maxsize` have different semantics.

The **state file** records rotation timestamps and coordinates concurrent runs. Keep your exercise state separate from the system state. A policy file specifies what should happen; the resulting archives show what actually happened.

### Preview versus execute

```bash
logrotate --debug --state ~/workspace/logrotate.state ~/workspace/logrotate.conf
logrotate --verbose --force --state ~/workspace/logrotate.state ~/workspace/logrotate.conf
```

`--debug` changes neither logs nor state. `--verbose` prints diagnostic detail during normal operation. `--force` requests rotation even if the normal time/size criterion does not call for it; it is useful for a controlled test, not a command to repeat casually on production evidence.

## Guided Practice — Investigate and Rotate

The lab provides **synthetic training records**, including a real binary journal imported from synthetic events. No journald daemon or systemd manager is running. `journalctl --file` reads the supplied evidence offline; the exercise does not generate events in the host's journal.

Work as `learner` without sudo. Source files under `/opt/log-lab` are read-only. Your rotation exercise is a separate writable copy under `~/workspace/logs`.

### 1. Extract current errors

```bash
cat /opt/log-lab/application.log
grep ' ERROR ' /opt/log-lab/application.log > ~/workspace/errors.txt
cat ~/workspace/errors.txt
```

Save only the full matching lines, in their original order. Do not include line numbers, headers, blank lines, or a copy of the command.

### 2. Search the archive

```bash
zcat /opt/log-lab/application.log.1.gz
zgrep ' ERROR ' /opt/log-lab/application.log.1.gz > ~/workspace/archive-errors.txt
```

Compare the request IDs and timestamps. Request `r42` appears on both sides of the rotation boundary, so searching only the current file would miss its earlier timeout.

### 3. Query the offline journal

Inspect the available boots and records:

```bash
journalctl --file=/opt/log-lab/events.journal --list-boots --no-pager
journalctl --file=/opt/log-lab/events.journal --utc --no-pager -o short-iso
```

Save only `learnops-api.service` messages at warning severity or more severe from **10:00:00 through 10:10:00 UTC on 2026-01-15**, including both endpoints:

```bash
journalctl --file=/opt/log-lab/events.journal \
  -u learnops-api.service -p warning \
  --since '2026-01-15 10:00:00 UTC' \
  --until '2026-01-15 10:10:00 UTC' \
  --utc --no-pager -o cat > ~/workspace/journal-errors.txt
```

Do not add `-b` here: the exercise selects archived records by their explicit date range, not the browser container's current boot. Inspect the file and explain why unrelated services, informational messages, and records outside the window are absent.

### 4. Write and preview the rotation policy

```bash
nano ~/workspace/logrotate.conf
```

Use the exact standard policy shown above. Keep the absolute log path and the seven listed directives, with no extra blocks, scripts, includes, or directives. Directive order and whole-line comments may vary.

```bash
logrotate --debug --state ~/workspace/logrotate.state ~/workspace/logrotate.conf
ls -l ~/workspace/logs
```

The active log should still contain its original records. Debug output alone does not complete a rotation task.

### 5. Perform the first rotation

```bash
logrotate --verbose --force --state ~/workspace/logrotate.state ~/workspace/logrotate.conf
ls -l ~/workspace/logs
cat ~/workspace/logs/app.log.1
stat -c '%a %U %G' ~/workspace/logs/app.log
```

Expect an empty active `app.log` owned by `learner:learner` with mode `640`. The original data should be intact in plain `app.log.1`; `delaycompress` leaves that newest archive readable without decompression.

### 6. Write one new record and rotate again

There is no application writing to this file, so add the specified stand-in record once:

```bash
printf 'after-first-rotation\n' >> ~/workspace/logs/app.log
logrotate --verbose --force --state ~/workspace/logrotate.state ~/workspace/logrotate.conf
cat ~/workspace/logs/app.log.1
zcat ~/workspace/logs/app.log.2.gz
wc -c ~/workspace/logs/app.log
```

After the second rotation:

- `app.log.1` contains only `after-first-rotation` and a newline.
- `app.log.2.gz` decompresses to the complete original log.
- The active `app.log` is empty and retains the requested mode and ownership.

The earlier rotation task remains complete in this final state. Submit the lab now. If you lose the required archive layout, start a fresh lab and repeat the exercise; do not delete or fabricate evidence to hide a mistaken rotation.

## Independent Challenge

The challenge supplies worker incident records, a different UTC window, and a deliberately incorrect policy. It asks for **weekly retention of two archives with immediate compression** and a more restrictive active-file mode. Read each requirement instead of copying the standard policy unchanged.

Both rotations must preserve the original log and the requested marker in the correct compressed generations. The validator checks the configuration, state record, archive content, and active file; a correct-looking filename with incorrect data will not pass.

## Troubleshooting Checklist

| Symptom | What to inspect |
| --- | --- |
| No matching text entries | Correct file, case, record format, time range, and older/compressed generations |
| No journal results | Unit name, priority threshold, time zone, boot selection, journal source, permissions, and retention |
| A previous boot is missing | `--list-boots`, storage mode, and whether older records were retained |
| Rotation does nothing | Debug mode, an empty or missing log, eligibility rules, state, and whether the tool is scheduled |
| Newest archive is not compressed | `delaycompress` may be intentional |
| Application stops logging after rotation | New file permissions and whether the writer reopened its output |
| Rotation reports permission errors | Log and directory ownership, configuration permissions, execution user, and any service sandbox restrictions |
| Disk space remains used after deletion | A process may still hold an open descriptor to the deleted file |

On a host where it is installed and you have appropriate access, `lsof +L1` can help locate open deleted files. Compare `df -h` with directory-level usage such as `du -sh /var/log` rather than assuming they measure the same thing. Preserve evidence, then use the owning application's documented reopen or controlled restart procedure.

## Quick Reference

```bash
tail -n 50 LOG                         # Recent lines
tail -F LOG                            # Follow the filename with retry
grep -C 2 'pattern' LOG                # Matches plus context
zgrep 'pattern' LOG.gz                 # Search a gzip archive
journalctl -u UNIT -b -p warning       # Live-host unit/boot/severity query
journalctl --list-boots                # Retained boots
journalctl --file=FILE -o short-iso     # Offline binary journal
journalctl --disk-usage                # Journal storage usage
logrotate -d -s STATE CONFIG           # Dry run
logrotate -v -f -s STATE CONFIG        # Deliberate forced test rotation
```

Replace uppercase placeholders with actual values. For this lesson, rotate only the disposable workspace logs and use the dedicated state file.

## Further Reading

- [journalctl reference](https://manpages.debian.org/bookworm/systemd/journalctl.1.en.html)
- [Journald configuration](https://manpages.debian.org/bookworm/systemd/journald.conf.5.en.html)
- [logrotate reference](https://manpages.debian.org/bookworm/logrotate/logrotate.8.en.html)
- [GNU Coreutils — tail](https://www.gnu.org/software/coreutils/manual/html_node/tail-invocation.html)
- [Offline journal import](https://manpages.debian.org/bookworm/systemd-journal-remote/systemd-journal-remote.8.en.html)
