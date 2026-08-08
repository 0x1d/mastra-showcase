# Mastra AI Framework — Showcase

> A hands-on demonstration of Mastra's core features — agents, workflows, tools, memory, RAG, evals, and observability — containerized and ready to run.

Built with [Mastra](https://mastra.ai), a TypeScript framework for building AI-powered applications and agents.

## Architecture Overview

Mastra follows a **primitive-composable** design: a single `Mastra` instance wires together agents, workflows, tools, memory, RAG, evals, storage, vector stores, and observability.

```mermaid
graph TD
    User[User / Browser] -->|http://localhost:4111| Studio[Mastra Studio UI]
    User -->|http://localhost:4111/api| API[Mastra API Server]

    API --> Agents[4 Agents]
    API --> Workflows[6 Workflows]
    API --> Tools[7 Tools]
    API --> Scorers[3 Scorers]

    Agents --> Memory[(LibSQL Memory)]
    Agents --> VectorStore[(LibSQL Vector)]
    API --> Obs[(DuckDB Observability)]
```

For the conceptual architecture, design principles, composition matrix, and supported integrations, see [Architecture](docs/architecture.md).

## Implemented Features

| Feature | What It Demonstrates | Details |
|---|---|---|
| **Agents** | 4 agents — weather, research, memory, RAG — with distinct roles, tools, and memory | [Docs](docs/features.md#1-agents) |
| **Workflows** | 6 workflows — sequential, branching, parallel, error-handling, and human-in-the-loop patterns | [Docs](docs/features.md#2-workflows) |
| **Tools** | 7 tools — weather API, research utilities, and RAG document processing | [Docs](docs/features.md#3-tools) |
| **Memory** | Conversation history, working memory, and observational memory | [Docs](docs/features.md#4-memory) |
| **RAG** | Document creation, chunking, and semantic retrieval with grounded answers | [Docs](docs/features.md#5-rag-retrieval-augmented-generation) |
| **MCP** | MCP-compatible tools (client/server integration prepared for) | [Docs](docs/features.md#6-mcp-model-context-protocol) |
| **Evals** | Prebuilt + custom LLM-judged scorers for measuring agent quality | [Docs](docs/features.md#7-evals) |
| **Observability** | Tracing, logging, and metrics with PII filtering and DuckDB storage | [Docs](docs/features.md#8-observability) |

## Quick Start

### Prerequisites

- **Node.js** ≥ 22.13.0
- **OpenAI API key** (for agent LLM calls)
- **Docker & Docker Compose** (for containerized deployment)

### Local Development

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env and set OPENAI_API_KEY=sk-your-key-here

# 3. Start development server (with hot reload)
npm run dev

# 4. Open Mastra Studio
open http://localhost:4111
```

### Docker (Recommended)

```bash
export OPENAI_API_KEY=sk-your-key-here
docker compose up -d
open http://localhost:4111
```

## Project Structure

```
mastra/
├── src/mastra/
│   ├── index.ts                    # Mastra instance — wires all components
│   ├── agents/                     # weather, research, memory, rag agents
│   ├── tools/                      # weather, research, and RAG tools
│   ├── workflows/                  # sequential, branching, parallel, HITL
│   └── scorers/                    # tool accuracy, completeness, translation
├── docs/                           # Architecture, features, walkthroughs
├── Dockerfile                      # Multi-stage build with Studio
├── docker-compose.yml              # Port 4111, health check, persistent volume
├── .env.example                    # Environment variable template
└── package.json                    # Dependencies and scripts
```

## Documentation

| Document | Contents |
|---|---|
| [Architecture](docs/architecture.md) | Design principles, mermaid diagrams, composition matrix, integrations |
| [Features Deep-Dive](docs/features.md) | Implementation details for every demonstrated feature |
| [Code Walkthroughs](docs/code-walkthroughs.md) | Annotated code examples for agents, workflows, tools, and scorers |
| [Usage & API](docs/usage.md) | API endpoints, Mastra Studio, and `curl` examples |
| [Deployment](docs/deployment.md) | Docker setup, environment variables, and health checks |

## Official Documentation

| Topic | URL |
|---|---|
| **Mastra Docs (Home)** | https://mastra.ai/docs |
| **Getting Started** | https://mastra.ai/docs/getting-started |
| **Agents** | https://mastra.ai/docs/agents |
| **Workflows** | https://mastra.ai/docs/workflows |
| **Tools** | https://mastra.ai/docs/tools |
| **Memory** | https://mastra.ai/docs/memory |
| **RAG** | https://mastra.ai/docs/rag |
| **MCP** | https://mastra.ai/docs/mcp |
| **Evals & Scorers** | https://mastra.ai/docs/evals |
| **Observability** | https://mastra.ai/docs/observability |
| **Studio** | https://mastra.ai/docs/studio |
| **Deployment** | https://mastra.ai/docs/deployment |
