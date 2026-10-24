# Local development

[← Back to LearnOps](../README.md)

## Quick start

The recommended setup runs the API, frontend, PostgreSQL and Redis in Docker Compose. Database and cache ports are intentionally not published to the host.

### 1. Configure

Copy `.env.example` to `.env`. Generate **four independent values** by running `openssl rand -hex 32` separately for each of:

- `JWT_SECRET`
- `POSTGRES_PASSWORD`
- `REDIS_PASSWORD`
- `OAUTH_TOKEN_ENCRYPTION_KEY`

Keep these values secret and restrict `.env` permissions (`chmod 600 .env`). Configure GitHub OAuth. The full Compose stack defaults to `http://localhost:3002`; use that homepage in your local GitHub OAuth app. The callback is `http://localhost:3000/api/auth/callback`.

### 2. Start the stack

```bash
docker build -f backend/docker/Dockerfile.lab -t learnops-lab:latest .
docker compose up -d --build
docker compose ps
```

Open [localhost:3002](http://localhost:3002). The API health endpoint is [localhost:3000/api/health](http://localhost:3000/api/health). Docker must provide `/var/run/docker.sock` for lab orchestration.

Compose passes its internal database connection fields and Redis credentials to the backend. It does not use the root `DATABASE_URL`. Resend and Cloudinary settings from `.env` are also forwarded to the backend container.

For host-run backend development, use separately configured local data services and set `DATABASE_URL`, `REDIS_URL`, and the corresponding credentials; the private Compose services are not reachable at localhost. Do not add public database/cache port mappings to work around this restriction.

See [data-service security and existing-installation migration](DATA_SERVICE_SECURITY.md) before updating an existing database volume. This Compose setup remains a development configuration; Docker-daemon access and production HTTPS need separate deployment controls.

## Configuration

Use [`.env.example`](../.env.example) for backend/Compose settings and [the frontend template](../frontend/.env.example) for `frontend/.env.local`. See [deployment settings](DEPLOYMENT.md) for production. Keep credentials in local environment files or your deployment's secret store.

| Setting | Purpose |
| --- | --- |
| `DATABASE_URL`, `REDIS_URL` | Connections for separately managed services; use TLS for remote connections |
| `POSTGRES_PASSWORD`, `REDIS_USERNAME`, `REDIS_PASSWORD` | Unique database password and Redis ACL credentials |
| `OAUTH_TOKEN_ENCRYPTION_KEY` | Independent 64-character hex key for stored GitHub tokens |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | Session signing and token lifetime |
| `FRONTEND_URL` | Frontend origin used by the backend; `http://localhost:3001` for local development |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_CALLBACK_URL` | GitHub OAuth; local callback: `http://localhost:3000/api/auth/callback` |
| `RESEND_API_KEY`, `EMAIL_FROM` | Email verification and email-based registration; use a sender configured in Resend |
| `LAB_IMAGE` | Docker image for labs; defaults to `learnops-lab:latest` |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Optional profile-image uploads |
| `PUBLIC_APP_URL` | Public HTTPS application URL used in exported GitHub portfolios |
| `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_WS_URL` | Frontend API and terminal endpoints; set in `frontend/.env.local` when overriding local defaults |

GitHub setup is covered in the [OAuth guide](GITHUB_OAUTH_SETUP.md). Lesson notes can be browsed without configuring a sign-in provider; signed-in learning features need a working authentication flow.

## Working on lessons

### Adding or improving lessons

Each complete lesson lives under `backend/lessons/<course>/<lesson>/`:

| File | Purpose |
| --- | --- |
| `metadata.json` | Lesson details, objectives, and standard-lab tasks |
| `content.md` | Explanations, command examples, and references |
| `quiz.json` | Questions, answers, and explanations |
| `scenarios.json` | Applied scenarios and challenge-lab task definitions |
| `lab-setup.sh` / `validation.sh` | Prepare and validate the standard lab |
| `challenge-setup.sh` / `challenge-validation.sh` | Prepare and validate the challenge lab |

Use the existing Linux lessons as a reference, and keep task definitions, setup instructions, and validators aligned. Adding a folder alone does not register a lesson: the database catalog and prerequisites must also be updated.

### Checks

Run the checks relevant to your changes from the repository root:

```bash
npm test --prefix backend
npm run build --prefix backend
npm run check:lessons --prefix backend
npm run lint --prefix frontend
npm run build --prefix frontend
```

For Linux lab changes, see the [lab validation guide](LINUX_LAB_VALIDATION.md) for Docker-based regression coverage and requirements.

