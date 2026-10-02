# Local development

[← Back to LearnOps](../README.md)

## Quick start

The recommended development setup runs PostgreSQL and Redis in Docker, with the API and frontend running locally.

**You need:** Node.js 20.9 or newer, npm, Git, and Docker with Compose. Installing the backend's native terminal dependency may also require Python 3 and C/C++ build tools (Xcode Command Line Tools on macOS, or your Linux distribution's build tools).

### 1. Clone and configure

```bash
git clone https://github.com/shaheeeer-dev/LearnOps.git
cd LearnOps
cp .env.example .env
```

Edit the root `.env`:

- Replace `JWT_SECRET` with a random secret of at least 32 characters.
- Keep the local PostgreSQL, Redis, and frontend URL defaults for this setup.
- Configure GitHub OAuth to sign in with GitHub, or Resend to register with email. See [configuration](#configuration) below.

The backend reads the **root `.env`**. The frontend's API and WebSocket defaults already point to the local backend.

### 2. Start dependencies and build the lab image

With Docker running:

```bash
docker compose up -d postgres redis
docker build -f backend/docker/Dockerfile.lab -t learnops-lab:latest .
```

On the first start of a fresh database volume, Compose loads the schema and seed data from `database/`. Wait for PostgreSQL and Redis to be healthy before starting the API; check with `docker compose ps`.

The backend connects to Docker through `/var/run/docker.sock`. On Docker Desktop, enable the default Docker socket if it is not available at that path.

### 3. Install and run

Install dependencies from the repository root:

```bash
npm ci --prefix backend
npm ci --prefix frontend
```

Start the API in one terminal:

```bash
cd backend
npm run dev
```

Start the frontend in another:

```bash
cd frontend
npm run dev
```

Open **[localhost:3001](http://localhost:3001)**. The API runs on port `3000`; its health endpoint is [`/api/health`](http://localhost:3000/api/health).

<details>
<summary><strong>Running the entire application with Docker Compose</strong></summary>

The repository also includes frontend and backend containers. Build the lab image using the command above first.

The containerized frontend is exposed on **port 3002**, while the checked-in backend configuration uses `FRONTEND_URL: http://localhost:3001`. Before starting the full stack, change the backend's `FRONTEND_URL` in `docker-compose.yml` to `http://localhost:3002`, and use that homepage URL in your GitHub OAuth app.

```bash
docker compose up --build
```

Open [localhost:3002](http://localhost:3002). Stop locally running API/frontend processes first to avoid port conflicts.

Compose forwards the GitHub OAuth variables from the root `.env`. Optional email and image-upload integrations require their variables to be added to the backend service's `environment` section as well; simply adding them to `.env` does not pass them into that container.

This Compose configuration is for local development. The backend mounts the host Docker socket to manage lab containers, which grants it control over the Docker daemon.

</details>

## Configuration

Use [`.env.example`](../.env.example) as the configuration reference. Keep credentials in local environment files or your deployment's secret store.

| Setting | Purpose |
| --- | --- |
| `DATABASE_URL`, `REDIS_URL` | PostgreSQL and Redis connections |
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

