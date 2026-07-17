# LearnOps
Open-source interactive Linux &amp; DevOps learning platform

```
LearnOps/
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.tsx
│   │   │   └── page.tsx
│   │   └── styles/
│   │       └── globals.css
│   ├── package.json
│   ├── tsconfig.json
│   ├── next.config.js
│   ├── tailwind.config.js
│   └── postcss.config.js
├── backend/
│   ├── src/
│   │   └── index.ts
│   ├── package.json
│   └── tsconfig.json
├── docker/
│   ├── backend.Dockerfile
│   └── frontend.Dockerfile
├── .github/
│   └── workflows/
│       └── ci-cd.yml
├── docker-compose.yml
├── .gitignore
├── .env.example
└── README.md
```

## Quick Start (Docker Compose)

Run the full stack locally with Docker Compose (requires Docker):

```bash
docker-compose up --build
```

This starts the backend API on `http://localhost:3000` and the frontend on `http://localhost:3002` in Docker.

If you run the frontend directly with `npm run dev`, it uses `http://localhost:3001`.

## Local Development

Backend (in a separate terminal):

```bash
cd backend
npm install
npm run dev
```

Frontend (in a separate terminal):

```bash
cd frontend
npm install
npm run dev
```

## Lessons & Challenges

Lesson content and labs live under `backend/lessons/`. Each lesson includes `content.md`, `lab-setup.sh`, and `validation.sh`.
Challenge labs are provided as `challenge-setup.sh` and `challenge-validation.sh` in each lesson folder.
