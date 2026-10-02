<div align="center">
  <img src="frontend/public/logo.png" alt="LearnOps" width="112" />

  <h1>LearnOps</h1>
  <h3>Build the skills to run real systems.</h3>

  <p>Hands-on Linux &amp; DevOps learning.<br />Understand the concepts. Work in the terminal. Solve the problem.</p>

  <p>
    <a href="LICENSE"><img src="https://img.shields.io/badge/Open_source-MIT-8b5cf6?style=flat-square" alt="Open source under the MIT license" /></a>
    <a href="#practice-in-a-real-terminal"><img src="https://img.shields.io/badge/Practice-Browser_labs-2563eb?style=flat-square" alt="Practice with browser labs" /></a>
    <a href="#make-your-progress-visible"><img src="https://img.shields.io/badge/Progress-GitHub_portfolios-181717?style=flat-square&logo=github" alt="GitHub learning portfolios" /></a>
  </p>

  <p>
    <a href="#the-learnops-experience">Explore LearnOps</a> ·
    <a href="backend/lessons">Browse lessons</a> ·
    <a href="docs/LOCAL_DEVELOPMENT.md">Run locally</a> ·
    <a href="#contribute">Contribute</a>
  </p>
</div>

---

## Knowledge becomes skill when you use it.

Understanding a command is a starting point. Knowing when to use it, checking what changed, and finding your way through a problem takes practice.

**LearnOps brings that practice into the learning experience.** Lessons, quizzes, live terminals, and troubleshooting challenges work together to help you build confidence with Linux and DevOps. You learn a concept, put it to work, and get feedback on the result.

Whether you are opening a terminal for the first time or strengthening your foundations for an engineering role, LearnOps gives you a structured place to learn by doing.

## The LearnOps experience

### Learn with a clear path

Follow connected lessons with explanations, practical examples, and command references. Check your understanding with quizzes, revisit topics when you need them, and build on what you have already learned.

The course navigation keeps the learning path in view, so you can see where you are and choose what to explore next. Lesson notes are available to read without an account.

### Practice in a real terminal

Open a Linux environment directly in your browser and work with real commands, files, users, packages, and processes. Guided tasks give each session a purpose, while a dedicated lab environment gives you room to experiment.

**Your work is checked against the system itself.** Submit a lab to see which tasks are complete and what still needs attention. Adjust your approach, try again, and learn from the feedback.

### Learn to solve the problem

Move from guided exercises into scenarios and challenge labs. Apply familiar concepts to a fresh situation, investigate what is wrong, and work toward a verifiable result.

This is where individual commands become a troubleshooting process: inspect, reason, act, and check.

### Make your progress visible

Keep track of completed lessons, quiz results, XP, and learning streaks. Build momentum with a clear record of the work you have done.

Connect GitHub to turn successful lab completions into a learning portfolio, with a progress dashboard, lesson reports, and validated task evidence. Add your own notes alongside that record to explain what you learned.

[Explore GitHub learning portfolios →](docs/GITHUB_PROGRESS_PORTFOLIO.md)

## From understanding to application

| Read | Check | Practice | Apply |
| :--- | :--- | :--- | :--- |
| Understand the concept through explanations and examples. | Test your understanding with a quiz. | Complete tasks in an interactive Linux lab. | Use your skills in scenarios and challenge labs. |

Each part supports the next. Return to the notes, repeat an exercise, or review your results as you work through the learning path.

**[Browse the learning material →](backend/lessons)**

## Built in the open

LearnOps is open source and MIT licensed. Explore how the platform works, run it locally, improve a lesson, or contribute a feature.

| Part | Built with |
| --- | --- |
| Learning experience | Next.js, React, TypeScript, Tailwind CSS |
| Interactive terminal | xterm.js, Socket.IO, node-pty |
| Application API | Express, TypeScript |
| Learning records and sessions | PostgreSQL, Redis |
| Lab environments | Docker, Ubuntu |

### Run LearnOps locally

Clone the repository to get started:

```bash
git clone https://github.com/shaheeeer-dev/LearnOps.git
cd LearnOps
```

Follow the **[local development guide](docs/LOCAL_DEVELOPMENT.md)** to configure authentication, start the services, and build the lab environment.

## Contribute

Great learning experiences depend on clear explanations, useful exercises, and thoughtful feedback. Contributions to all three are welcome.

- **Improve the learning material** — clarify an explanation, refine a quiz, or create a practical exercise.
- **Make the platform better** — improve accessibility, polish the experience, or fix a bug.
- **Share what you find** — report confusing instructions, unexpected behavior, or ideas for improvement.

Read the [contribution guidelines](CONTRIBUTING.md) before getting started. For lesson work, see the [authoring notes](docs/LOCAL_DEVELOPMENT.md#working-on-lessons) and [lab validation guide](docs/LINUX_LAB_VALIDATION.md).

## Documentation

| Guide | What it covers |
| --- | --- |
| [Local development](docs/LOCAL_DEVELOPMENT.md) | Installation, configuration, running the platform, and development checks |
| [GitHub authentication](docs/GITHUB_OAUTH_SETUP.md) | Connecting a GitHub OAuth application |
| [Learning portfolios](docs/GITHUB_PROGRESS_PORTFOLIO.md) | How completed work becomes a GitHub portfolio |
| [Lab validation](docs/LINUX_LAB_VALIDATION.md) | How exercises are checked and tested |
| [Environment reference](.env.example) | Application settings and integration credentials |

## License

[MIT](LICENSE) — use, modify, and build on LearnOps.

---

<div align="center">
  <strong>Your next skill starts with practice.</strong><br /><br />
  <a href="backend/lessons">Explore the lessons</a> ·
  <a href="docs/LOCAL_DEVELOPMENT.md">Run LearnOps locally</a>
</div>
