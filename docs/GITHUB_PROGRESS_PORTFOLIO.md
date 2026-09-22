# GitHub learning portfolios

A successful standard lab sync builds a GitHub-native learning portfolio in the
linked account's `learnops-progress` repository:

- `README.md`: visual dashboard, current course progress, expandable checklists,
  recent completions, milestones and a recommended next lesson.
- `assets/learning-dashboard.svg`: repository-hosted dashboard artwork.
- `<course>/README.md`: navigable course overview and learning objectives.
- `<course>/<lesson>/submission.md`: completion details and validated task evidence.
- `HISTORY.md`: links to every recorded completion.
- `progress.json`: an explicit export of public learning data.
- `LEARNING_GUIDE.md`: guidance on adding personal notes and how syncing works.

Existing repositories upgrade on the next successful standard-lab completion.
Previously completed lessons are rebuilt from the database, so the dashboard
includes recorded history, not just the latest lesson. Users can add `notes.md`
files beside lesson reports; files outside the generated paths are preserved.
Generated files are refreshed on each sync and should not be manually edited.

## Accuracy and privacy

Completion is stored before reading the progress snapshot. Every lesson counts
once. Scores come from the latest successful **standard lab submission**, not
from quiz scores. Elapsed time is a start-to-completion interval including breaks,
not active study time. Missing historical scores remain unknown. Courses show
only registered lessons, rather than a hardcoded roadmap of future courses.

Exports include the GitHub username and learning results. They exclude email,
internal user IDs, access tokens, lab credentials, container IDs and raw terminal
output. Only passed task descriptions are extracted from validator output.

Existing repository visibility is preserved; new repositories retain the
existing public default. No live learner repositories are modified during tests.

## GitHub behavior

All generated files are written in one commit on the repository's actual default
branch. A Git tree based on the existing tree preserves user-added files. Branch
updates never force-push. A conflicting update retries with both a fresh branch
head and a fresh database snapshot. Authentication and rate-limit failures do not
trigger repository creation; only a 404 does. GitHub failure does not undo local
lesson completion. A later successful sync rebuilds the dashboard from the database.

The presentation uses GitHub-native navigation and expandable sections; it does
not require scripts, GitHub Pages, extra workflows or third-party badge services.
See [GitHub's collapsed-section documentation](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/organizing-information-with-collapsed-sections)
and [Git tree API documentation](https://docs.github.com/en/rest/git/trees).

## Public links and local preview

Set `PUBLIC_APP_URL` to the deployed HTTPS LearnOps URL for direct lesson links.
A public HTTPS `FRONTEND_URL` is a fallback. Local/private addresses are omitted
from public repositories.

Generate sample files without publishing or accessing a user's account:

```sh
cd backend
node -r ts-node/register/transpile-only scripts/preview_github_portfolio.ts /tmp/learnops-portfolio-preview
```

The generated portfolio is illustrative sample data, not a user's actual record.
