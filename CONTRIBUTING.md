# Contributing to LearnOps

Help make practical Linux and DevOps learning more accessible. Contributions can be a clearer explanation, a better exercise, an accessibility improvement, or a platform feature. You do not need to work on application code to make a useful contribution.

[Project overview](README.md) · [Local development](docs/LOCAL_DEVELOPMENT.md) · [Lab validation](docs/LINUX_LAB_VALIDATION.md)

## Find a place to start

| If you enjoy… | You can help by… |
| --- | --- |
| Teaching and writing | Improving explanations, examples, quizzes, and troubleshooting scenarios |
| Working with Linux | Creating realistic exercises and strengthening lab validation |
| Building interfaces | Improving navigation, terminal interactions, responsiveness, and accessibility |
| Backend development | Improving authentication, lesson access, progress tracking, and lab services |
| Testing and documentation | Reproducing bugs, covering regressions, and keeping setup instructions accurate |

For a small correction or focused bug fix, open a pull request directly. For a new course, a substantial feature, or an architectural change, open an issue first so the approach and scope can be discussed before implementation.

## Report a bug or suggest an improvement

A useful bug report includes:

- What you were trying to do and where it happened.
- Steps someone else can follow to reproduce it.
- What you expected and what actually happened.
- Relevant browser, operating system, and local setup details.
- Screenshots or a short log excerpt when they help explain the problem.

For lesson issues, include the course, lesson, and affected question or task. For feature suggestions, describe the learner's problem and how your proposal would help.

Remove credentials, access tokens, and personal information from logs and screenshots before sharing them. Do not post sensitive security exploit details in a public issue; use GitHub's private vulnerability reporting option if it is enabled for the repository.

## Set up your workspace

Follow the [local development guide](docs/LOCAL_DEVELOPMENT.md) for dependencies, environment configuration, authentication, and lab setup.

Create a branch from `main` in your fork or in the repository if you have write access. Use a descriptive name, such as `fix/terminal-resize` or `docs/permission-examples`.

Keep each pull request focused on one problem. Separate unrelated cleanup, dependency upgrades, and formatting changes so reviewers can understand the intended behavior.

## Work on the platform

Follow the surrounding code's structure and conventions. Read any applicable `AGENTS.md` instructions before using a coding agent; frontend work has additional guidance in [frontend/AGENTS.md](frontend/AGENTS.md).

- Keep learner-facing copy clear and actionable. Explain what happened and what the learner can do next.
- Check keyboard access, focus behavior, loading states, and error states when changing an interface.
- Keep authorization and prerequisite checks on the server. A hidden button is not an access control.
- Preserve existing learner progress when changing the lesson catalog or database structure.
- Add or update regression tests when changing behavior, especially around authentication, terminal access, validation, or completion tracking.
- Keep secrets out of code and fixtures. Document new settings in [`.env.example`](.env.example) and the relevant setup guide.

Documentation-only changes generally need link, formatting, and accuracy checks rather than application tests.

## Work on lessons

A lesson should help the learner understand a concept, practice it, and apply it independently. Use a complete lesson in [backend/lessons](backend/lessons) as a reference for the file formats and teaching structure.

### Lesson structure

Place lessons under `backend/lessons/<course>/<lesson>/`.

| File | Responsibility |
| --- | --- |
| `metadata.json` | Identity, objectives, lesson details, and standard-lab task definitions |
| `content.md` | Explanations, examples, command references, and teaching material |
| `quiz.json` | Questions, answer choices, correct answers, and explanations |
| `scenarios.json` | Applied scenarios and challenge-lab task definitions |
| `lab-setup.sh` | Prepare the standard practice environment |
| `validation.sh` | Check the standard lab's required outcomes |
| `challenge-setup.sh` | Prepare a separate challenge environment |
| `challenge-validation.sh` | Check the challenge lab's required outcomes |

### Teaching standards

- State what the learner will be able to do, and align the notes, quiz, lab, and challenge with those objectives.
- Explain why a command is useful, what it changes, and how to check its result.
- Use commands and examples that work in the supplied environment. Explain distribution-specific behavior when it matters.
- Write quiz explanations that teach the reasoning behind an answer. Avoid ambiguous questions and accidental clues.
- Give lab tasks observable outcomes. Keep instructions precise enough that success does not depend on guessing a filename or interpreting an unstated requirement.
- Use scenarios to develop troubleshooting judgment. Challenge labs should apply the concepts in a fresh situation.

### Lab standards

**Run setup and validation scripts only in disposable lab containers.** They can change users, permissions, packages, and processes; they must not be run directly on your workstation.

Keep exercises compatible with the platform's lab environment, including disabled networking and resource limits. If an exercise needs packages or fixtures, prepare them in the lab image or setup process.

Task IDs and descriptions must stay aligned across metadata, scenario definitions, setup instructions, and validators. Standard tasks use `T1`, `T2`, and so on; challenge tasks use `C1`, `C2`, and so on.

Validators must inspect actual system state, report the complete expected task set, and fail until every required task passes. A fresh lab should not award credit before the learner does the work. Check both incomplete and completed states, including incorrect solutions that could otherwise receive credit.

See the [lab validation guide](docs/LINUX_LAB_VALIDATION.md) for the result contract and regression coverage.

### Catalog and prerequisites

Adding a lesson folder alone does not make it available in the application. Update the database catalog, prerequisite relationships, and relevant migration coverage as part of the change.

Preserve existing lesson identities and learner records. Check that a fresh installation and an existing database both receive the intended catalog changes.

## Validate your changes

Run commands from the repository root unless noted otherwise. Start with checks relevant to the files and behavior you changed.

| Change | Checks |
| --- | --- |
| Backend behavior | `npm test --prefix backend` and `npm run build --prefix backend` |
| Frontend behavior | `npm run lint --prefix frontend` and `npm run build --prefix frontend`, plus a browser check of the affected flow |
| Lesson files | `npm run check:lessons --prefix backend`, plus content review and the applicable lab tests |
| Documentation | Verify links, anchors, examples, and formatting |

The lesson file checker checks required-file presence; it does not establish content correctness or validate lab behavior. It can also report incomplete material elsewhere in the repository. Identify existing failures separately from anything introduced by your change.

For Linux lab changes, build the image and run the container-based regression suite:

```bash
docker build -f backend/docker/Dockerfile.lab -t learnops-lab:test .
LAB_IMAGE=learnops-lab:test python3 backend/scripts/test_linux_labs.py
```

For Linux catalog or migration changes:

```bash
python3 backend/scripts/test_linux_catalog.py
```

These checks require Docker and Python 3. Consult the [CI workflow](.github/workflows/ci.yml) for the automated checks, service requirements, and integration smoke tests.

If a check cannot run or fails, describe the limitation and include the relevant output in your pull request. Do not present an unrun check as passing.

## Open a pull request

Target **`main`**. Use a title that describes the change, and write the description for someone who has not followed your work.

Include:

- **Problem:** what needs to improve, with a linked issue if one exists.
- **Change:** the resulting behavior and any important implementation decisions.
- **Validation:** checks you ran and their results, including known limitations.
- **Visuals:** screenshots or a short recording for visible interface changes.
- **Compatibility:** any configuration, migration, or setup steps reviewers need to know.

For lesson changes, summarize the learning objectives and confirm that notes, quiz answers, lab instructions, scenarios, and validators agree. For bug fixes, explain how you reproduced the issue and verified the correction.

Respond to review feedback in the same pull request and keep its description aligned with the final scope.

## Work together respectfully

Be constructive, specific, and patient. Explain the reasoning behind suggestions, ask when context is missing, and keep feedback focused on the work. Learners and contributors arrive with different levels of experience; make room for questions.

## License

By submitting a contribution, you agree that it will be distributed under the project's [MIT License](LICENSE). Contribute material you have the right to share, and preserve attribution or license notices where required.
