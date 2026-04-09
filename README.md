# tsch-dojo

> WIP

A self-hosted practice environment for [type-challenges](https://github.com/type-challenges/type-challenges) — with progress tracking, AI hints, community solution diffs, and a TypeScript knowledge base.

![TypeScript](https://img.shields.io/badge/TypeScript-5.4-3178c6?style=flat-square&logo=typescript)
![Bun](https://img.shields.io/badge/Bun-1.2-fbf0df?style=flat-square&logo=bun)
![Elysia](https://img.shields.io/badge/Elysia-1.4-a855f7?style=flat-square)

## Features

- **Monaco Editor** — bare TypeScript environment with strict mode, no AI inline completions (forces genuine understanding)
- **Real-time type checking** — Monaco's TS language service + on-demand `tsc` test runner
- **Progress tracking** — completion status, time spent, attempt count, per-challenge history
- **AI hints** — Socratic hints via [SiliconFlow](https://siliconflow.cn) (`Kimi-K2.5`), triggered manually only
- **Post-solve explanation** — AI analysis of your solution, alternatives, and edge cases
- **Community solution diff** — compare your answer against imported GitHub solutions
- **Knowledge base** — 13 TypeScript type system topics (conditional types, mapped types, infer, etc.) linked to challenge tags
- **Dashboard** — progress by difficulty, time stats, resume/next-up shortcuts

## Stack

| Layer | Tech |
|---|---|
| Runtime | [Bun](https://bun.sh) |
| Backend | [Elysia](https://elysiajs.com) + `bun:sqlite` |
| Frontend | React 18 + Vite + [Monaco Editor](https://microsoft.github.io/monaco-editor/) |
| AI | SiliconFlow API (OpenAI-compatible) |
| Deployment | Docker + nginx |

## Prerequisites

- [Bun](https://bun.sh) ≥ 1.2
- The [type-challenges](https://github.com/type-challenges/type-challenges) repo cloned locally (for the `questions/` directory)
- A [SiliconFlow](https://siliconflow.cn) API key

## Local Development

```bash
# 1. Clone this repo next to type-challenges/
git clone https://github.com/kiramyby/tsch-dojo
cd tsch-dojo

# 2. Set up environment
cp .env.example .env
# Edit .env — add your SILICONFLOW_API_KEY

# 3. Install dependencies
cd backend && bun install
cd ../frontend && bun install

# 4. Start backend (in one terminal)
cd backend
QUESTIONS_DIR=../../type-challenges/questions bun dev
# → http://localhost:3001

# 5. Start frontend (in another terminal)
cd frontend
bun run dev
# → http://localhost:5173
```

> The frontend proxies `/api` to `localhost:3001` via Vite, so no CORS config needed locally.

## Docker Deployment

```bash
# 1. Set environment variables
cp .env.example .env
# Fill in SILICONFLOW_API_KEY and CORS_ORIGIN (your domain)

# 2. Build and start
docker compose up -d --build
```

The `questions/` directory is mounted read-only from `../questions` (relative to `docker-compose.yml`). Adjust the volume path in `docker-compose.yml` if needed.

SQLite data is persisted in a named Docker volume (`tc-data`).

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `SILICONFLOW_API_KEY` | ✅ | SiliconFlow API key |
| `CORS_ORIGIN` | ✅ (prod) | Your frontend domain, e.g. `https://dojo.example.com` |
| `QUESTIONS_DIR` | — | Path to `type-challenges/questions/` (default: `../../questions`) |
| `TSC_PATH` | — | Path to `tsc` binary (default: `tsc`) |
| `GITHUB_TOKEN` | — | GitHub token for solution fetching (increases rate limits) |

## Importing Community Solutions

```bash
cd backend

# Fetch solutions for all challenges (slow, ~190 requests)
GITHUB_TOKEN=ghp_xxx BACKEND_URL=http://localhost:3001 bun src/scripts/fetch-solutions.ts

# Fetch for a specific challenge
bun src/scripts/fetch-solutions.ts 00004
```

Solutions are stored in SQLite and shown in the diff panel after opening a challenge.

## Project Structure

```
tsch-dojo/
├── backend/
│   ├── src/
│   │   ├── db/index.ts          # bun:sqlite setup & migrations
│   │   ├── knowledge.ts         # TypeScript topic knowledge base
│   │   ├── routes/
│   │   │   ├── challenges.ts    # GET /challenges, /challenges/:id
│   │   │   ├── progress.ts      # GET/POST /progress
│   │   │   ├── ai.ts            # POST /ai/hint, /ai/explain (SSE streaming)
│   │   │   ├── solutions.ts     # GET /solutions/:id, POST /solutions/import
│   │   │   └── typecheck.ts     # POST /typecheck (spawns tsc)
│   │   ├── scripts/
│   │   │   └── fetch-solutions.ts
│   │   └── server.ts            # Elysia app entry
│   └── data/                    # SQLite DB (git-ignored)
│
├── frontend/
│   └── src/
│       ├── components/
│       │   ├── ChallengeEditor.tsx  # Main coding view
│       │   ├── MonacoEditor.tsx     # Editor wrapper (strict TS, no ghost text)
│       │   ├── ChallengeList.tsx    # Sidebar with filter/search
│       │   ├── Dashboard.tsx        # Stats & progress overview
│       │   ├── AIHintPanel.tsx      # Hint & explain panels (streaming)
│       │   ├── DiffViewer.tsx       # Community solution diff
│       │   └── KnowledgePanel.tsx   # Linked TypeScript concepts
│       ├── store/useStore.ts        # Zustand global state
│       └── api/client.ts           # Typed API client
│
├── docker-compose.yml
├── Dockerfile.backend
├── Dockerfile.frontend
└── nginx.conf
```

## AI Model

By default uses `Pro/moonshotai/Kimi-K2.5` via SiliconFlow. To switch models, change `MODEL` in `backend/src/routes/ai.ts`.

Any OpenAI-compatible API works — update `baseURL` and `apiKey` in the same file.

## License

MIT
