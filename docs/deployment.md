# Deployment

> Containerized deployment of the showcase via Docker and Docker Compose, plus environment configuration.

## Files

| File | Purpose |
|---|---|
| [`Dockerfile`](../Dockerfile) | Multi-stage build (node:22-slim, builder → production) with `--studio` flag |
| [`docker-compose.yml`](../docker-compose.yml) | Service orchestration with health check and persistent volume |
| [`.dockerignore`](../.dockerignore) | Excludes node_modules, .env, and build artifacts from context |

## Configuration

| Variable | Default | Description |
|---|---|---|
| `OPENAI_API_KEY` | — | **Required.** OpenAI API key for LLM calls |
| `PORT` | `4111` | Server listening port |
| `MASTRA_STUDIO_PATH` | `/app/studio` | Path to Studio SPA assets |
| `MASTRA_LOG_LEVEL` | `info` | Log level (debug, info, warn, error) |

## Ports & Volumes

| Resource | Value | Purpose |
|---|---|---|
| Port | `4111` | API Server + Studio UI |
| Volume | `mastra-data` → `/app/data` | Persistent database files |

## Docker (Recommended)

```bash
# 1. Set your OpenAI API key
export OPENAI_API_KEY=sk-your-key-here

# 2. Start the stack
cd /workspace/shared/mastra
docker compose up -d

# 3. Access Mastra Studio
open http://localhost:4111

# 4. View logs
docker compose logs -f

# 5. Stop the stack
docker compose down
```

## Verify Deployment

```bash
# Check container health
docker compose ps

# List agents
curl http://localhost:4111/api/agents

# List workflows
curl http://localhost:4111/api/workflows

# List tools
curl http://localhost:4111/api/tools
```

## Build from Source

```bash
# Production build (includes Studio UI)
npm run build

# Start production server
npm start

# Docker build
docker compose build
docker compose build --no-cache  # force rebuild
```

## Health Check

The container polls `http://localhost:4111/` every 30 seconds. The Dockerfile also checks `/api/openapi.json` as a fallback.
