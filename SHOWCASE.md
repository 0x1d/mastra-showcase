# Mastra AI Framework — Showcase Documentation

> A hands-on demonstration of Mastra's core features: agents, workflows, tools, memory, RAG, evals, and observability — containerized and ready to run.

---

## Table of Contents

1. [Introduction](#introduction)
2. [Architecture Overview](#architecture-overview)
3. [Project Structure](#project-structure)
4. [Feature Deep-Dive](#feature-deep-dive)
   - [Agents](#1-agents)
   - [Workflows](#2-workflows)
   - [Tools](#3-tools)
   - [Memory](#4-memory)
   - [RAG](#5-rag-retrieval-augmented-generation)
   - [MCP](#6-mcp-model-context-protocol)
   - [Evals](#7-evals)
   - [Observability](#8-observability)
5. [Code Walkthroughs](#code-walkthroughs)
6. [Components Reference](#components-reference)
7. [Installation & Quick Start](#installation--quick-start)
8. [Mastra Studio](#mastra-studio)
9. [API Reference & Usage Examples](#api-reference--usage-examples)
10. [Docker Deployment](#docker-deployment)
11. [Official Documentation](#official-documentation)

---

## Introduction

**Mastra** is a TypeScript framework for building AI-powered applications and agents. It provides a modular, composable architecture centered around a core `Mastra` class that wires together agents, workflows, tools, memory, RAG, MCP servers, evals, storage, vector stores, and observability.

### Value Proposition

| Capability | What Mastra Provides |
|---|---|
| **Agents** | Autonomous LLM entities that reason, call tools, and iterate until a goal is met |
| **Workflows** | Graph-based orchestration with explicit control flow (sequencing, branching, parallelism) |
| **Tools** | Schema-validated functions that extend agent capabilities with external data and actions |
| **Memory** | Conversation history, working memory, observational memory, and semantic recall |
| **RAG** | Document processing, chunking, embedding, and retrieval-augmented generation |
| **MCP** | Model Context Protocol client/server for universal tool and resource integration |
| **Evals** | Built-in and custom scorers for measuring agent quality in real time |
| **Observability** | Tracing, logging, and metrics with configurable exporters |

### What This Showcase Demonstrates

This project at `/workspace/shared/mastra/` implements working examples of every major Mastra feature:

- **4 agents** — weather, research, memory, and RAG
- **6 workflows** — sequential, branching, parallel, error-handling, and human-in-the-loop patterns
- **7 tools** — weather API, research utilities, and RAG document processing
- **3 scorers** — prebuilt and custom LLM-judged evaluators
- **Full observability stack** — LibSQL + DuckDB storage, OpenTelemetry tracing, PII filtering
- **Docker deployment** — single-command startup with Mastra Studio UI

For the complete feature analysis from the research phase, see [`FEATURE_ANALYSIS.md`](./FEATURE_ANALYSIS.md).

---

## Architecture Overview

Mastra follows a **primitive-composable** design: agents use tools, workflows orchestrate agents and steps, scorers evaluate outputs, and memory threads across conversations — all wired through a single `Mastra` instance.

```
┌──────────────────────────────────────────────────────────┐
│                      Mastra Instance                      │
│                                                           │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐ │
│  │  Agents   │  │Workflows │  │   MCP    │  │  Evals   │ │
│  │  (4)      │  │  (6)     │  │ Servers  │  │(Scorers) │ │
│  └─────┬─────┘  └─────┬────┘  └────┬─────┘  └────┬─────┘ │
│        │              │            │             │        │
│  ┌─────┴──────────────┴────────────┴─────────────┴─────┐ │
│  │                  Core Services                      │ │
│  │  ┌────────┐  ┌────────┐  ┌────────┐  ┌──────────┐ │ │
│  │  │Storage │  │ Vector │  │Memory  │  │Telemetry │ │ │
│  │  │ LibSQL │  │ LibSQL │  │        │  │ (DuckDB) │ │ │
│  │  └────────┘  └────────┘  └────────┘  └──────────┘ │ │
│  └─────────────────────────────────────────────────────┘ │
│                                                           │
│  ┌──────────┐  ┌──────────┐                              │
│  │  Tools   │  │  Logger  │                              │
│  │  (7)     │  │  (Pino)  │                              │
│  └──────────┘  └──────────┘                              │
└──────────────────────────────────────────────────────────┘
                        │
              ┌─────────┴──────────┐
              │                    │
    ┌─────────▼──────┐   ┌────────▼───────┐
    │   Server/API   │   │  Studio (GUI)  │
    │   Port 4111    │   │  Agent Editor, │
    │                │   │  Workflow Viz  │
    └────────────────┘   └────────────────┘
```

### Key Design Principles

1. **Primitive-composable** — Agents use tools; workflows orchestrate agents and steps; evals score outputs; memory threads across conversations.
2. **Model routing via `provider/model`** — Unified string format (`'openai/gpt-5-mini'`) routes to 40+ providers.
3. **Storage abstraction** — LibSQL (primary), DuckDB (observability), with support for PostgreSQL, MongoDB, and more.
4. **Schema-first** — All inputs/outputs use Standard JSON Schema via Zod for type inference and runtime validation.
5. **Observability built-in** — Tracing, logging, and metrics are first-class with configurable exporters.

### Showcase Runtime Architecture

```mermaid
graph TD
    User[User/Browser] -->|http://localhost:4111| Studio[Mastra Studio UI]
    User -->|http://localhost:4111/api| API[Mastra API Server]
    API --> Agents[4 Agents]
    API --> Workflows[6 Workflows]
    API --> Tools[7 Tools]
    API --> Scorers[3 Scorers]
    Agents --> Memory[(LibSQL Memory)]
    Agents --> VectorStore[(LibSQL Vector)]
    API --> Obs[(DuckDB Observability)]
```

---

## Project Structure

```
/workspace/shared/mastra/
├── src/mastra/
│   ├── index.ts                    # Mastra instance — wires all components
│   ├── agents/
│   │   ├── weather-agent.ts        # Weather + activity suggestions
│   │   ├── research-agent.ts       # Search, summarize, entity extraction
│   │   ├── memory-agent.ts         # Memory capabilities demo
│   │   └── rag-agent.ts            # Document processing + retrieval
│   ├── tools/
│   │   ├── weather-tool.ts         # Open-Meteo API integration
│   │   ├── research-tools.ts       # Search, summarize, extract entities
│   │   └── rag-tools.ts            # Chunk, create document, semantic search
│   ├── workflows/
│   │   ├── weather-workflow.ts     # Sequential: fetch → plan activities
│   │   ├── document-workflow.ts    # Sequential: validate → analyze → summarize
│   │   ├── order-workflow.ts       # Branching: small vs large order paths
│   │   ├── enrichment-workflow.ts  # Parallel: social + financial + geo
│   │   ├── error-handling-workflow.ts  # Branching + retries + fallback
│   │   └── review-workflow.ts      # Human-in-the-loop suspend/resume
│   └── scorers/
│       └── weather-scorer.ts       # Tool accuracy, completeness, translation
├── Dockerfile                      # Multi-stage build with Studio
├── docker-compose.yml              # Port 4111, health check, persistent volume
├── .env.example                    # Environment variable template
├── package.json                    # Dependencies and scripts
├── FEATURE_ANALYSIS.md             # Research-phase feature analysis
└── SHOWCASE.md                     # This document
```

---

## Feature Deep-Dive

### 1. Agents

**Package:** `@mastra/core` | **Showcase files:** `src/mastra/agents/`

Agents are autonomous LLM-powered entities that reason about goals, decide which tools to use, and iterate until a final answer is reached. They are defined via the `Agent` class with instructions, a model, optional tools, memory, and scorers.

| Concept | Showcase Implementation |
|---|---|
| **Agent class** | Four agents with distinct roles and tool sets |
| **Instructions** | System prompts defining behavior and expertise |
| **Model routing** | `'openai/gpt-5-mini'` across all agents |
| **Tools** | Attached via `tools` object in constructor |
| **Memory** | `Memory` instance with configurable options |
| **Scorers** | Live evaluation on weather agent outputs |
| **`.generate()` / `.stream()`** | Used in weather workflow's `plan-activities` step |

**When to use agents:** Open-ended tasks where steps aren't known in advance — the agent decides which tools to call and when to stop.

See [Code Walkthrough: Weather Agent](#weather-agent) and [Research Agent](#research-agent).

---

### 2. Workflows

**Package:** `@mastra/core` | **Showcase files:** `src/mastra/workflows/`

Workflows define complex sequences with explicit control flow using method-chaining: `.then()`, `.branch()`, `.parallel()`, `.commit()`. Each step has typed `inputSchema` and `outputSchema` validated by Zod.

| Workflow | Pattern | Steps | Demonstrates |
|---|---|---|---|
| `weather-workflow` | Sequential (`.then()`) | fetch-weather → plan-activities | Agent invocation from workflow step |
| `document-workflow` | Sequential | validate → analyze → summarize | Multi-step data pipeline |
| `order-workflow` | Branching (`.branch()`) | validate → small/large → finalize | Conditional routing by order size |
| `enrichment-workflow` | Parallel (`.parallel()`) | lookup → social/financial/geo → merge | Concurrent data fetching |
| `error-handling-workflow` | Branching + retries | fetch → validate → process/error → report | Error recovery and fallback |
| `review-workflow` | Suspend/resume | prepare → human review → process decision | Human-in-the-loop |

**When to use workflows:** Tasks with a known execution order where you need fine-grained control over data flow.

See [Code Walkthrough: Weather Workflow](#weather-workflow) and [Order Workflow](#order-workflow-branching).

---

### 3. Tools

**Package:** `@mastra/core/tools` | **Showcase files:** `src/mastra/tools/`

Tools extend agent capabilities via `createTool()` with `id`, `description`, `inputSchema`, `outputSchema`, and `execute`. All schemas use Zod for runtime validation.

| Tool | ID | File | Description |
|---|---|---|---|
| Weather | `get-weather` | `weather-tool.ts` | Fetches current weather from Open-Meteo API |
| Web Search | `web-search` | `research-tools.ts` | Simulated web search with mock database |
| Summarize | `summarize-text` | `research-tools.ts` | Concise summaries with key points |
| Extract Entities | `extract-entities` | `research-tools.ts` | Named entity extraction via pattern matching |
| Chunk Document | `chunk-document` | `rag-tools.ts` | Recursive text splitting via `MDocument` |
| Create Document | `create-document` | `rag-tools.ts` | Structured `MDocument` from raw text |
| Semantic Search | `semantic-search` | `rag-tools.ts` | Keyword-based document similarity search |

**How tools compose in this showcase:**
- Tools are attached to **agents** in their constructor
- Workflow steps can call tools directly or invoke agents that use tools
- Tools follow the same schema pattern used by **MCP** tool exposure (see MCP section)

See [Code Walkthrough: Weather Tool](#weather-tool) and [RAG Tools](#rag-tools).

---

### 4. Memory

**Package:** `@mastra/memory` | **Showcase files:** `src/mastra/agents/memory-agent.ts`, `research-agent.ts`, `rag-agent.ts`

Memory enables agents to remember conversations, user preferences, and observations across interactions. Requires a storage provider (LibSQL in this showcase).

| Memory Feature | Agent | Configuration |
|---|---|---|
| **Conversation History** | All memory-enabled agents | `lastMessages: 20–50` |
| **Working Memory** | memory-agent, research-agent | Structured templates for user profile and research context |
| **Observational Memory** | memory-agent | Background compression with configurable token thresholds |
| **Semantic Recall** | Disabled in showcase | Requires Mastra instance at Memory creation time (see note below) |

> **Implementation note:** `semanticRecall` is disabled in agent Memory configurations because Memory instances are created at module scope before the Mastra instance (with its LibSQLVector store) exists. The Mastra config in `src/mastra/index.ts` registers `LibSQLVector` for future semantic recall support once Memory is instantiated post-Mastra initialization.

See [Code Walkthrough: Memory Agent](#memory-agent).

---

### 5. RAG (Retrieval-Augmented Generation)

**Package:** `@mastra/rag` | **Showcase files:** `src/mastra/tools/rag-tools.ts`, `src/mastra/agents/rag-agent.ts`

RAG enhances LLM outputs by incorporating relevant context from user data. This showcase demonstrates the document processing pipeline using Mastra's `MDocument` class.

| RAG Stage | Tool | Implementation |
|---|---|---|
| **Document creation** | `create-document` | `MDocument.fromText()` with metadata |
| **Chunking** | `chunk-document` | Recursive strategy with configurable size/overlap |
| **Retrieval** | `semantic-search` | Keyword-based similarity scoring (production would use vector embeddings) |
| **Generation** | rag-agent | Agent synthesizes retrieved context into grounded answers |

The RAG agent orchestrates all three tools: it searches the knowledge base, chunks documents when needed, and cites sources in responses.

See [Code Walkthrough: RAG Agent & Tools](#rag-agent--tools).

---

### 6. MCP (Model Context Protocol)

**Package:** `@mastra/mcp` | **Reference:** [`FEATURE_ANALYSIS.md`](./FEATURE_ANALYSIS.md#feature-6-mcp-model-context-protocol)

MCP is Mastra's universal plugin system for connecting AI agents to external tools and resources. It supports both **client** (consuming external tools) and **server** (exposing Mastra components) modes.

| MCP Concept | Mastra Support | Showcase Status |
|---|---|---|
| **MCPClient** | Connect to external MCP servers | Not implemented (conceptual) |
| **MCPServer** | Expose agents, tools, workflows via MCP | Not implemented (conceptual) |
| **Tool schema pattern** | Same `createTool()` used by MCP | All 7 showcase tools are MCP-compatible |
| **Tool Approval** | `requireToolApproval` for human-in-the-loop | Demonstrated via review-workflow pattern |
| **Transport** | stdio and HTTP/SSE | Available for production integration |

While this showcase does not include an MCP server or client, every tool defined with `createTool()` follows the schema pattern that MCP servers expose. Adding MCP to this project would look like:

```typescript
import { MCPServer } from '@mastra/mcp'

export const server = new MCPServer({
  id: 'mastra-showcase',
  name: 'Mastra Showcase Server',
  version: '1.0.0',
  agents: { weatherAgent, researchAgent, memoryAgent, ragAgent },
  tools: { weatherTool, searchTool, summarizeTool, /* ... */ },
  workflows: { weatherWorkflow, documentWorkflow, /* ... */ },
})
```

See the [official MCP docs](https://mastra.ai/docs/mcp) for full integration guidance.

---

### 7. Evals

**Package:** `@mastra/evals` | **Showcase files:** `src/mastra/scorers/weather-scorer.ts`, `src/mastra/agents/weather-agent.ts`

Scorers provide quantifiable metrics for measuring agent quality. This showcase attaches three scorers to the weather agent with 100% sampling rate.

| Scorer | Type | Purpose |
|---|---|---|
| **Tool Call Accuracy** | Prebuilt (`createToolCallAccuracyScorerCode`) | Validates weather tool was called correctly |
| **Completeness** | Prebuilt (`createCompletenessScorer`) | Checks response completeness |
| **Translation Quality** | Custom LLM-judged (`createScorer`) | Evaluates non-English location translation |

Custom scorers use a pipeline: `.preprocess()` → `.analyze()` → `.generateScore()` → `.generateReason()`, with an LLM judge for the analysis step.

See [Code Walkthrough: Scorers](#scorers).

---

### 8. Observability

**Package:** `@mastra/observability` | **Showcase file:** `src/mastra/index.ts`

Observability captures tracing, logging, and metrics for every agent run, workflow step, tool call, and model interaction.

| Signal | Implementation |
|---|---|
| **Tracing** | OpenTelemetry spans via `Observability` config |
| **Logging** | `PinoLogger` at info level |
| **Storage** | `MastraCompositeStore` — LibSQL (default) + DuckDB (observability domain) |
| **Exporters** | `MastraStorageExporter` + `MastraPlatformExporter` |
| **PII Filtering** | `SensitiveDataFilter` span output processor |
| **Studio** | Built-in UI for inspecting traces at http://localhost:4111 |

All agents, workflows, and tools in this showcase are automatically traced — no additional instrumentation required.

See [Code Walkthrough: Mastra Instance](#mastra-instance-configuration).

---

## Code Walkthroughs

### Mastra Instance Configuration

The central wiring point registers all agents, workflows, scorers, storage, vectors, logging, and observability:

```typescript
// src/mastra/index.ts
export const mastra = new Mastra({
  workflows: { weatherWorkflow, documentWorkflow, orderWorkflow, /* ... */ },
  agents: { weatherAgent, researchAgent, memoryAgent, ragAgent },
  scorers: { toolCallAppropriatenessScorer, completenessScorer, translationScorer },
  storage: new MastraCompositeStore({
    id: 'composite-storage',
    default: new LibSQLStore({ id: "mastra-storage", url: "file:./mastra.db" }),
    domains: {
      observability: await new DuckDBStore().getStore('observability'),
    }
  }),
  vectors: {
    libsql: new LibSQLVector({ id: 'mastra-vector', url: 'file:./mastra.db' }),
  },
  logger: new PinoLogger({ name: 'Mastra', level: 'info' }),
  observability: new Observability({
    configs: {
      default: {
        serviceName: 'mastra',
        exporters: [new MastraStorageExporter(), new MastraPlatformExporter()],
        spanOutputProcessors: [new SensitiveDataFilter()],
      },
    },
  }),
});
```

---

### Weather Agent

The weather agent demonstrates tools, scorers, and basic memory:

```typescript
// src/mastra/agents/weather-agent.ts
export const weatherAgent = new Agent({
  id: 'weather-agent',
  name: 'Weather Agent',
  instructions: `You are a helpful weather assistant...`,
  model: 'openai/gpt-5-mini',
  tools: { weatherTool },
  scorers: {
    toolCallAppropriateness: {
      scorer: scorers.toolCallAppropriatenessScorer,
      sampling: { type: 'ratio', rate: 1 },
    },
    completeness: {
      scorer: scorers.completenessScorer,
      sampling: { type: 'ratio', rate: 1 },
    },
    translation: {
      scorer: scorers.translationScorer,
      sampling: { type: 'ratio', rate: 1 },
    },
  },
  memory: new Memory(),
});
```

---

### Weather Tool

A schema-validated tool that geocodes a city name and fetches weather from the Open-Meteo API:

```typescript
// src/mastra/tools/weather-tool.ts
export const weatherTool = createTool({
  id: 'get-weather',
  description: 'Get current weather for a location',
  inputSchema: z.object({
    location: z.string().describe('City name'),
  }),
  outputSchema: z.object({
    temperature: z.number(),
    feelsLike: z.number(),
    humidity: z.number(),
    windSpeed: z.number(),
    windGust: z.number(),
    conditions: z.string(),
    location: z.string(),
  }),
  execute: async (inputData) => {
    return await getWeather(inputData.location);
  },
});
```

---

### Research Agent

Demonstrates multi-tool agents with working memory:

```typescript
// src/mastra/agents/research-agent.ts
export const researchAgent = new Agent({
  id: 'research-agent',
  name: 'Research Agent',
  instructions: `You are a Research Agent specialized in gathering, analyzing, and summarizing information...`,
  model: 'openai/gpt-5-mini',
  tools: { searchTool, summarizeTool, extractEntitiesTool },
  memory: new Memory({
    options: {
      lastMessages: 30,
      semanticRecall: false,
      workingMemory: {
        enabled: true,
        template: `# Research Context
Current Topic: {{topic}}
Findings So Far: {{findings}}
Sources Consulted: {{sources}}`,
      },
    },
  }),
});
```

---

### Memory Agent

Showcases all memory features — conversation history, working memory, and observational memory:

```typescript
// src/mastra/agents/memory-agent.ts
export const memoryAgent = new Agent({
  id: 'memory-agent',
  name: 'Memory Agent',
  instructions: `You are a Memory Agent that demonstrates Mastra's memory capabilities...`,
  model: 'openai/gpt-5-mini',
  memory: new Memory({
    options: {
      lastMessages: 50,
      semanticRecall: false,
      workingMemory: {
        enabled: true,
        template: `# User Profile
Name: {{name}}
Communication Style: {{communicationStyle}}
Interests: {{interests}}
Preferences: {{preferences}}`,
      },
      observationalMemory: {
        enabled: true,
        observation: { messageTokens: 20000 },
        reflection: { observationTokens: 40000 },
        activateAfterIdle: 300000,
      },
    },
  }),
});
```

Use with resource and thread identifiers when calling via API:

```bash
curl -X POST http://localhost:4111/api/agents/memory-agent/generate \
  -H "Content-Type: application/json" \
  -d '{
    "messages": ["My name is Alex and I prefer concise responses."],
    "memory": { "resource": "user-alex", "thread": "session-1" }
  }'
```

---

### RAG Agent & Tools

The RAG pipeline uses `MDocument` for chunking and keyword-based search:

```typescript
// src/mastra/tools/rag-tools.ts — chunking with MDocument
export const chunkDocumentTool = createTool({
  id: 'chunk-document',
  description: 'Split a document into chunks using recursive character text splitting.',
  inputSchema: z.object({
    text: z.string(),
    chunkSize: z.number().default(512),
    overlap: z.number().default(50),
  }),
  execute: async ({ text, chunkSize, overlap }) => {
    const doc = MDocument.fromText(text);
    await doc.chunk({ strategy: 'recursive', maxSize: chunkSize, overlap });
    const docs = doc.getDocs();
    return { chunks: docs.map((d, i) => ({ text: String(d), index: i })), totalChunks: docs.length };
  },
});
```

```typescript
// src/mastra/agents/rag-agent.ts
export const ragAgent = new Agent({
  id: 'rag-agent',
  name: 'RAG Agent',
  instructions: `You are a RAG Agent that demonstrates Mastra's document processing and retrieval capabilities...`,
  model: 'openai/gpt-5-mini',
  tools: { chunkDocumentTool, createDocumentTool, semanticSearchTool },
  memory: new Memory({ options: { lastMessages: 20, semanticRecall: false } }),
});
```

---

### Weather Workflow

A two-step sequential workflow that fetches weather then invokes the weather agent for activity planning:

```typescript
// src/mastra/workflows/weather-workflow.ts
const weatherWorkflow = createWorkflow({
  id: 'weather-workflow',
  inputSchema: z.object({ city: z.string() }),
  outputSchema: z.object({ activities: z.string() }),
})
  .then(fetchWeather)    // Step 1: Open-Meteo API call
  .then(planActivities); // Step 2: Weather agent streams activity suggestions

weatherWorkflow.commit();
```

The `plan-activities` step demonstrates calling an agent from within a workflow:

```typescript
execute: async ({ inputData, mastra }) => {
  const agent = mastra?.getAgent('weatherAgent');
  const response = await agent.stream([{ role: 'user', content: prompt }]);
  // ... collect streamed text
}
```

---

### Order Workflow (Branching)

Demonstrates conditional routing with `.branch()`:

```typescript
// src/mastra/workflows/order-workflow.ts
const orderWorkflow = createWorkflow({ id: 'order-workflow', /* schemas */ })
  .then(validateOrder)
  .branch([
    [async (ctx) => ctx.inputData.subtotal < 100, processSmallOrder],   // Auto-approve
    [async (ctx) => ctx.inputData.subtotal >= 100, processLargeOrder],  // Manual review
  ])
  .then(finalizeOrder);
```

---

### Enrichment Workflow (Parallel)

Demonstrates concurrent step execution with `.parallel()`:

```typescript
// src/mastra/workflows/enrichment-workflow.ts
const enrichmentWorkflow = createWorkflow({ id: 'enrichment-workflow', /* schemas */ })
  .then(lookupEntity)
  .parallel([fetchSocialStats, fetchFinancialData, fetchGeolocation])
  .then(mergeEnrichment);
```

---

### Review Workflow (Human-in-the-Loop)

Demonstrates suspend/resume for human approval:

```typescript
// src/mastra/workflows/review-workflow.ts
const requestHumanReview = createStep({
  id: 'request-human-review',
  resumeSchema: z.object({
    approved: z.boolean(),
    reviewerNotes: z.string().optional(),
  }),
  execute: async ({ inputData, suspend }) => {
    await suspend({
      reviewId: inputData.reviewId,
      title: inputData.title,
      message: `Please review "${inputData.title}" by ${inputData.author}`,
    }, { resumeLabel: 'review-decision' });
    return { /* pending state */ };
  },
});
```

---

### Scorers

Prebuilt and custom scorers attached to the weather agent:

```typescript
// src/mastra/scorers/weather-scorer.ts
export const toolCallAppropriatenessScorer = createToolCallAccuracyScorerCode({
  expectedTool: 'weatherTool',
  strictMode: false,
});

export const translationScorer = createScorer({
  id: 'translation-quality-scorer',
  name: 'Translation Quality',
  type: 'agent',
  judge: { model: 'openai/gpt-5-mini', instructions: '...' },
})
  .preprocess(({ run }) => ({ userText, assistantText }))
  .analyze({ /* LLM-judged analysis */ })
  .generateScore(({ results }) => { /* scoring logic */ })
  .generateReason(({ results, score }) => { /* explanation */ });
```

---

## Components Reference

### Agents

| Agent | ID | Tools | Memory Features |
|---|---|---|---|
| Weather Agent | `weather-agent` | `get-weather` | Conversation history |
| Research Agent | `research-agent` | `web-search`, `summarize-text`, `extract-entities` | History + working memory |
| Memory Agent | `memory-agent` | None | History + working memory + observational memory |
| RAG Agent | `rag-agent` | `chunk-document`, `create-document`, `semantic-search` | Conversation history |

### Workflows

| Workflow | ID | Pattern | Input | Output |
|---|---|---|---|---|
| Weather | `weather-workflow` | Sequential | `{ city }` | `{ activities }` |
| Document | `document-workflow` | Sequential | `{ title, content, author?, tags? }` | `{ summary, readingTimeMinutes, ... }` |
| Order | `order-workflow` | Branching | `{ customerId, items, ... }` | `{ orderId, status, ... }` |
| Enrichment | `enrichment-workflow` | Parallel | `{ entityId, entityType }` | `{ enriched, ... }` |
| Error Handling | `error-handling-workflow` | Branching + retries | `{ source, query }` | `{ success, summary, ... }` |
| Review | `review-workflow` | Suspend/resume | `{ title, body, author }` | `{ status, reviewId, ... }` |

### Scorers

| Scorer | Type | Attached To |
|---|---|---|
| Tool Call Accuracy | Prebuilt | weather-agent |
| Completeness | Prebuilt | weather-agent |
| Translation Quality | Custom LLM-judged | weather-agent |

### Storage & Observability

| Component | Backend | Purpose |
|---|---|---|
| Primary Storage | LibSQL (`mastra.db`) | Threads, messages, agent state |
| Vector Store | LibSQL Vector | Semantic recall (infrastructure ready) |
| Observability | DuckDB | Traces, spans, metrics |
| Logging | Pino (info level) | Structured application logs |
| PII Filter | SensitiveDataFilter | Redacts passwords, tokens, keys from spans |

---

## Installation & Quick Start

### Prerequisites

- **Node.js** ≥ 22.13.0
- **OpenAI API key** (for agent LLM calls)
- **Docker & Docker Compose** (for containerized deployment)

### Local Development

```bash
# 1. Navigate to the project
cd /workspace/shared/mastra

# 2. Install dependencies
npm install

# 3. Configure environment
cp .env.example .env
# Edit .env and set OPENAI_API_KEY=sk-your-key-here

# 4. Start development server (with hot reload)
npm run dev

# 5. Open Mastra Studio
open http://localhost:4111
```

### Docker (Recommended)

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

### Verify Deployment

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

### Build from Source

```bash
# Production build (includes Studio UI)
npm run build

# Start production server
npm start

# Docker build
docker compose build
docker compose build --no-cache  # force rebuild
```

---

## Mastra Studio

Mastra Studio is an interactive GUI served alongside the API on port 4111. In Docker, the Studio SPA is built with `mastra build --studio` and served via the `MASTRA_STUDIO_PATH` environment variable.

**Studio capabilities:**
- Agent playground — test agents with different messages and memory threads
- Workflow visualization — live status updates during execution
- Time travel debugging — replay individual workflow steps
- Observability dashboards — inspect traces, logs, and metrics
- Scorer management — view evaluation results

Access Studio at: **http://localhost:4111**

---

## API Reference & Usage Examples

### Endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/` | Mastra Studio UI |
| `GET` | `/api/agents` | List all agents |
| `GET` | `/api/agents/:agentId` | Get agent details |
| `POST` | `/api/agents/:agentId/generate` | Generate agent response |
| `POST` | `/api/agents/:agentId/stream` | Stream agent response |
| `GET` | `/api/workflows` | List all workflows |
| `GET` | `/api/workflows/:workflowId` | Get workflow details |
| `POST` | `/api/workflows/:workflowId/execute` | Execute workflow |
| `GET` | `/api/tools` | List all tools |
| `GET` | `/api/tools/:toolId` | Get tool details |

### Chat with Weather Agent

```bash
curl -X POST http://localhost:4111/api/agents/weather-agent/generate \
  -H "Content-Type: application/json" \
  -d '{
    "messages": ["What is the weather in London?"]
  }'
```

### Research a Topic

```bash
curl -X POST http://localhost:4111/api/agents/research-agent/generate \
  -H "Content-Type: application/json" \
  -d '{
    "messages": ["Research the Mastra AI framework and summarize your findings."]
  }'
```

### Test Memory Across Messages

```bash
# First message — establish preference
curl -X POST http://localhost:4111/api/agents/memory-agent/generate \
  -H "Content-Type: application/json" \
  -d '{
    "messages": ["My name is Alex. I love hiking and prefer detailed responses."],
    "memory": { "resource": "user-alex", "thread": "demo-thread" }
  }'

# Follow-up — agent should remember
curl -X POST http://localhost:4111/api/agents/memory-agent/generate \
  -H "Content-Type: application/json" \
  -d '{
    "messages": ["What do you know about my interests?"],
    "memory": { "resource": "user-alex", "thread": "demo-thread" }
  }'
```

### Execute Weather Workflow

```bash
curl -X POST http://localhost:4111/api/workflows/weatherWorkflow/execute \
  -H "Content-Type: application/json" \
  -d '{
    "city": "Tokyo"
  }'
```

### Execute Order Workflow (Branching)

```bash
# Small order — auto-approved
curl -X POST http://localhost:4111/api/workflows/orderWorkflow/execute \
  -H "Content-Type: application/json" \
  -d '{
    "customerId": "cust-001",
    "customerTier": "standard",
    "items": [{ "productId": "p1", "name": "Widget", "quantity": 1, "unitPrice": 25.00 }],
    "shippingAddress": "123 Main St"
  }'
```

### Execute Enrichment Workflow (Parallel)

```bash
curl -X POST http://localhost:4111/api/workflows/enrichmentWorkflow/execute \
  -H "Content-Type: application/json" \
  -d '{
    "entityId": "company-1",
    "entityType": "company"
  }'
```

---

## Docker Deployment

### Files

| File | Purpose |
|---|---|
| [`Dockerfile`](./Dockerfile) | Multi-stage build (node:22-slim, builder → production) with `--studio` flag |
| [`docker-compose.yml`](./docker-compose.yml) | Service orchestration with health check and persistent volume |
| [`.dockerignore`](./.dockerignore) | Excludes node_modules, .env, and build artifacts from context |

### Configuration

| Variable | Default | Description |
|---|---|---|
| `OPENAI_API_KEY` | — | **Required.** OpenAI API key for LLM calls |
| `PORT` | `4111` | Server listening port |
| `MASTRA_STUDIO_PATH` | `/app/studio` | Path to Studio SPA assets |
| `MASTRA_LOG_LEVEL` | `info` | Log level (debug, info, warn, error) |

### Ports & Volumes

| Resource | Value | Purpose |
|---|---|---|
| Port | `4111` | API Server + Studio UI |
| Volume | `mastra-data` → `/app/data` | Persistent database files |

### Health Check

The container polls `http://localhost:4111/` every 30 seconds. The Dockerfile also checks `/api/openapi.json` as a fallback.

---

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
| **Storage** | https://mastra.ai/docs/storage |
| **Model Providers** | https://mastra.ai/docs/models |

### Related Project Files

| File | Description |
|---|---|
| [`FEATURE_ANALYSIS.md`](./FEATURE_ANALYSIS.md) | Research-phase analysis of all Mastra features |
| [`src/mastra/index.ts`](./src/mastra/index.ts) | Mastra instance configuration |
| [`package.json`](./package.json) | Dependencies and npm scripts |
| [`.env.example`](./.env.example) | Environment variable template |

---

## Feature Composition Summary

This showcase demonstrates how Mastra features compose together:

| Pattern | Showcase Example |
|---|---|
| **Agent + Tools** | Weather agent calls Open-Meteo via `weatherTool` |
| **Agent + Memory** | Memory agent maintains user profile across threads |
| **Agent + Scorers** | Weather agent scored for tool accuracy and completeness |
| **Workflow + Agent** | Weather workflow invokes weather agent for activity planning |
| **Workflow + Branching** | Order workflow routes by order size |
| **Workflow + Parallel** | Enrichment workflow fetches social/financial/geo concurrently |
| **Workflow + HITL** | Review workflow suspends for human approval |
| **Tools + RAG** | RAG tools use `MDocument` for chunking and search |
| **Observability + All** | Every operation auto-traced to DuckDB storage |

For the full feature composition matrix and interoperability patterns, see [`FEATURE_ANALYSIS.md`](./FEATURE_ANALYSIS.md).
