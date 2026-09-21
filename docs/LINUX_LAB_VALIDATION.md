# Linux lab validation

The three standard Linux Fundamentals labs use five task IDs (`T1`–`T5`). Their
order matches `metadata.json` → `labTasks`, the lab setup instructions, and the
Interactive Lab section of each lesson. The UI maps results by ID rather than
matching fragments of task descriptions.

- **Linux Basics:** navigation, file search and text search produce named answer
  files. Expected output is captured during setup under `/lesson/expected`;
  changing a source file cannot change the expected answer. The copy exercise
  checks both the required text and the copied file contents.
- **Linux Permissions:** validation checks the owner execute bit and exact modes
  on the appropriate file/directory types. Numeric and symbolic solutions work.
- **Users & Groups:** the grader checks the home and shell, exact group membership,
  effective command-specific sudo policy, system UID plus non-login shell, and
  two independently observable password states. `contractor` starts unlocked;
  `returning` starts locked. The learner must reverse both states.

Every new lab starts with 0/5 tasks passing. Validation reports all five tasks on
every run and exits 1 until all tasks pass. Backend completion requires the full
expected task set, a COMPLETE marker and exit code 0. Missing, duplicate or
truncated task output cannot award completion. Docker output is decoded using
its framing protocol, including when headers span stream chunks.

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

`metadata.requiresSudo: true` explicitly enables setuid sudo for Users & Groups,
whose exercises require account administration. It remains a non-root terminal
in a container with no network or host mounts, with the existing capability and
resource limits. Sudo-enabled labs add only `AUDIT_WRITE` for sudo audit messages,
map the `lab` hostname to loopback, and configure password authentication using
`labCredentials` from lesson metadata. The same credentials appear beside the lab
objectives. Other lessons retain `no-new-privileges`. Lesson metadata is
trusted repository content, not a value accepted from the learner's request.

## Applying lesson changes

Restart the backend if it does not reload code automatically. Stop and start any
already-running lab to get fresh setup scripts and fixtures: existing containers
keep the scripts copied when they were created. No database migration is needed.
