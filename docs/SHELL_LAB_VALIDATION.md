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
