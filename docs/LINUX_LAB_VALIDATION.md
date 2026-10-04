# Linux lab validation

Each standard lab's sequential task IDs (`T1`, `T2`, ...) match `metadata.json`
→ `labTasks` and its setup instructions. Challenge IDs (`C1`, `C2`, ...) match
`scenarios.json` → `challengeLab.tasks`. Notes remain separate from lab tasks.
The UI maps results by ID rather than fragments of descriptions.

| Linux Fundamentals lesson | Standard tasks | Challenge tasks |
| --- | --- | --- |
| 1. Linux Basics & Filesystem | 5 | 3 |
| 2. Files, Directories & Links | 6 | 3 |
| 3. Reading, Editing & Finding Files | 7 | 3 |
| 4. Permissions & Ownership | 6 | 3 |
| 5. Advanced Permissions | 7 | 3 |
| 6. Users, Groups & Sudo | 8 | 4 |
| 7. Package Management | 6 | 3 |
| 8. Processes & Terminal Sessions | 7 | 4 |
| 9. Boot Process & Systemd | 6 | 4 |
| 10. Logs & Log Rotation | 6 | 4 |

Every fresh lab starts with zero tasks passing. Validators report the complete
task set on every run and exit 1 until all tasks pass. Backend completion requires
all expected tasks, a COMPLETE marker and exit code 0. Missing, duplicate or
truncated output cannot award completion. Docker output is decoded using its
framing protocol, including headers split across stream chunks.

## Lesson 6 coverage

The standard lab checks actual home ownership and shell, primary and supplementary
groups, effective command-specific sudo, system UID plus non-login shell and no
home directory, independently observable password locks, password aging and account
expiration, group renaming with a preserved GID, and deletion with retained data.

`contractor` starts password-unlocked; `returning` starts password-locked and
account-expired. Unlocking returning alone cannot complete the aging task.
`legacyops` owns a fixture whose GID and contents must survive renaming to `ops`.
Removing `retired` must retain its home and handover file but remove `retiredteam`.

The fresh challenge uses `staging`, `ops`, `auditors`, `svcuser`, and `returning`.
It checks the same account and sudo properties with different aging values.
Neither exercise requires systemd, nginx, SSH, or network access. Regression tests
execute the permitted sudo command as the target user and verify a different
command is refused; merely creating a sudoers filename cannot pass.

## Lesson 7 coverage

The shared image includes GPG and apt-utils plus the package-fixture builder.
Setup creates small real `.deb` packages, a signed local repository, and a
per-container public key. The temporary signing key is discarded. Internet
sources are disabled only within this disposable lab; no network access or new
container capabilities are required. DNF/YUM is covered in notes and assessment;
the executable exercises use Ubuntu APT.

The six standard tasks cover enabling the supplied signed source and refreshing
its index, installing a version and dependency, upgrading an existing package,
saving an installed-version query, removing while retaining configuration, and
purging. The three challenge tasks repair an unpacked package with a missing
runtime and an outdated dependency, then purge an obsolete application.

Validators inspect actual package state and verify packaged file checksums.
Source configuration, key readability, and cached signed metadata are checked
without running update on the learner's behalf. Tests cover missing keys,
verification bypasses, wrong versions, modified files, remove-versus-purge, and
an incomplete dependency repair. Both fresh modes start with zero tasks passing.

## Lesson 8 coverage

The image supplies procps (`ps`, `top`, `pgrep`, `pkill`), psmisc (`pstree`),
and tmux. Setup launches named, quiet copies of sleep as learner and stops one
worker as that same owner. This lesson retains `no-new-privileges` and needs no
sudo, extra scheduling capabilities, or permission to signal other users.

Seven standard tasks check the original PID/PPID, a resumed worker, targeted
termination with a surviving keeper, renice, a newly niced process, nohup with
explicit stream redirection, and a detached tmux session with the right pane
process. The four-task challenge combines recovery, priority, hangup protection,
and a separate tmux session. Seeded identities include kernel start times to
reject replacing a worker instead of resuming it. Dead or stopped workers,
symlink PID files, and fabricated output do not count as completed work.

Regression tests send an actual HUP signal and use a real pseudo-terminal to
exercise Ctrl+Z, bg, fg, Ctrl+C, tmux attach, and its detach key sequence. The
validator inspects current state without changing it. Learners must validate
while their requested processes and sessions exist; a lab reset discards them.
Setup workers belong to another shell, so jobs/fg/bg practice uses a job started
in the learner's interactive terminal rather than pretending to adopt a setup PID.

## Running the regression tests

Build the lab image if needed, then run the tests from the repository root:

```sh
docker build -f backend/docker/Dockerfile.lab -t learnops-lab:latest .
python3 backend/scripts/test_linux_labs.py
```

Or use `npm run test:linux-labs` in `backend`. Set `LAB_IMAGE` to test a different
image tag. The runner creates disposable containers, exercises commands as
`learner`, checks fresh/partial/incorrect/correct states, and removes its own
containers even after assertion failures. It does not execute account setup
scripts on the host. CI runs it after building the lab image.

Backend Jest tests also cover Docker stream decoding, malformed/truncated
validation output, setup failure cleanup and container privilege selection.

## Container privilege policy

`metadata.requiresSudo: true` explicitly enables setuid sudo for lessons 4–7,
whose exercises require privileged ownership, account, or package changes. It remains a non-root terminal
in a container with no network or host mounts, with the existing capability and
resource limits. Sudo-enabled labs add only `AUDIT_WRITE` for sudo audit messages,
map the `lab` hostname to loopback, and configure password authentication using
`labCredentials` from lesson metadata. The same credentials appear beside the lab
objectives. Other lessons retain `no-new-privileges`. Lesson metadata is
trusted repository content, not a value accepted from the learner's request.

## Applying lesson changes

Restart the backend if it does not reload code automatically. Stop and start any
already-running lab to get fresh setup scripts and fixtures: existing containers
keep the scripts copied when they were created. The Lesson 6 catalog title and description update automatically at backend startup.
Its existing ID and slug stay unchanged, preserving learner progress and links.

Lesson 7 requires rebuilding the lab image with the repository root as the build
context (use the command above). Its catalog entry and Lesson 6 prerequisite are
added automatically at backend startup. Existing lesson IDs and progress remain
unchanged. Start a fresh lab after rebuilding; existing containers retain their
old image and package state.

Lesson 8 also requires the rebuilt image for process tools and tmux. Its catalog
entry and Lesson 7 prerequisite are added at backend startup. Run both its
standard and challenge labs as learner without sudo. Processes and tmux sessions
survive only while that disposable lab remains alive.

## Lesson 9 coverage

The browser container retains Bash as PID 1. Lesson 9 uses actual `systemctl
--root` and `systemd-analyze verify` operations against a learner-owned fixture
at `~/workspace/system-root`. It does not simulate successful service starts or
boot a nested systemd instance. The fixture is not a complete OS image.

The standard lab repairs a service definition, enables it under the correct
target, disables a retired vendor unit, masks another, changes the default
target, and overrides a vendor service using an ExecStart reset. The challenge
uses different service names and durations and requires preserving an enabled
keeper unit. Both run without sudo and retain `no-new-privileges`.

Validators check unit-file state with systemctl, verify repaired units and
drop-ins with systemd-analyze as learner, and compare immutable fixture hashes.
A narrow configuration contract checks the specified exercise settings and
rejects unexpected overrides; it is not a general replacement for systemd's
parser. Test cases cover enabling a broken unit, incorrect enablement targets,
missing ExecStart resets, vendor edits or deletion, unintended keeper changes,
extra global overrides, and replacement executables. Fresh labs award no credit.
Static verification does not prove runtime startup or application health.

Rebuild the lab image for the systemd tools and Python validator runtime.
The new catalog entry and Lesson 8 prerequisite are added at backend startup.
Start a fresh lab after rebuilding to receive the updated image and fixtures.

## Lesson 10 coverage

Source files under `/opt/log-lab` are synthetic training evidence owned by root
and readable by learner. Setup imports synthetic journal-export records with
`systemd-journal-remote` into a real binary journal. Learners query that file
with `journalctl --file`, without a live journald or systemd manager. Fixtures
include two boots, unrelated units, severity decoys, and explicit UTC time-window
boundaries. Expected answers are held separately in the root-only lesson folder.

The standard lab extracts current and compressed text errors, filters journal
messages, and runs two real logrotate cycles with delayed compression. The
challenge uses different records, a narrower severity threshold, a broken
policy, immediate compression, and stricter active-file permissions. Both use
learner-owned workspace logs and separate state files; neither requires sudo.

Validators check exact evidence, a constrained exercise policy, the real
logrotate debug result, rotation state, archive contents, and active-file mode
and ownership. Validation never performs a rotation. Regression coverage includes
dry-run nonmutation, incorrect filters, wrong markers, invalid gzip, extra policy
directives, absent state records, symlink answers, and wrong file permissions.
The first rotation task remains passed after the required second rotation.

Rebuild the lab image to include logrotate, gzip, and systemd-journal-remote.
The catalog entry and Lesson 9 prerequisite are registered at backend startup.
Start a new lab after rebuilding; existing containers keep their old image.
