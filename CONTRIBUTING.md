# Contributing

Thanks for your interest in contributing to LearnOps! Basic guidelines:

- Create an issue to discuss large changes before implementing.
- Use feature branches: `feature/<name>` and open a pull request against `dev`.
- Run linters and tests before pushing:

```bash
cd backend && npm ci && npm run lint && npm test
cd frontend && npm ci && npm run lint
```

- Lessons: add new lesson folders under `backend/lessons/` following the existing structure:
  - `metadata.json`, `content.md`, `lab-setup.sh`, `validation.sh`, `quiz.json`, `scenarios.json`
- Keep changes small and focused; one logical change per PR.
