# Architecture

> Design principles, composition model, and supported integrations of the Mastra AI framework, and how this showcase wires them together.

## Design Principles

Mastra follows a **primitive-composable** design: a single `Mastra` instance wires together agents, workflows, tools, memory, RAG, evals, storage, vector stores, and observability.

1. **Primitive-composable** — Agents use tools; workflows orchestrate agents and steps; scorers evaluate outputs; memory threads across conversations.
2. **Model routing via `provider/model`** — A unified string format (e.g. `'openai/gpt-5-mini'`) routes to 40+ providers through one interface. Embedding models use `ModelRouterEmbeddingModel`.
3. **Storage abstraction** — Pluggable backends (LibSQL, PostgreSQL, DuckDB, MongoDB, etc.) for threads, messages, vector data, and observability.
4. **Schema-first** — All inputs and outputs use Standard JSON Schema via Zod (or Valibot/ArkType) for type inference and runtime validation.
5. **Observability built-in** — Tracing, logging, and metrics are first-class, with configurable exporters (Mastra Storage, OpenTelemetry, Langfuse, Datadog, etc.).

## Conceptual Architecture

```mermaid
graph TD
    M["Mastra Instance"] --> A["Agents"]
    M --> W["Workflows"]
    M --> MCP["MCP Servers"]
    M --> E["Evals (Scorers)"]
    M --> S["Storage (LibSQL)"]
    M --> V["Vector Stores (LibSQL)"]
    M --> Mem["Memory"]
    M --> T["Telemetry (DuckDB)"]
    M --> Tools["Tools"]
    M --> L["Logger (Pino)"]
    M -->|serves| API["Server / API (port 4111)"]
    M -->|serves| Studio["Mastra Studio (GUI)"]
```

## Showcase Runtime Architecture

This project wires the primitives above into a runnable container:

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

See [`src/mastra/index.ts`](../src/mastra/index.ts) for the central wiring point.

## Feature Composition Matrix

| Feature | Agents | Workflows | Tools | Memory | RAG | MCP | Evals | Observability |
|---|---|---|---|---|---|---|---|---|
| **Agents** | — | Call agents from steps | Agents use tools | Attach memory | Consume RAG context | Consume MCP tools | Attach scorers | Auto-traced |
| **Workflows** | Orchestrate agents | — | Steps call tools | Steps access memory | Steps can RAG | Steps can use MCP | Score step outputs | Auto-traced |
| **Tools** | Extend agent ability | Used in step exec | — | Tools have exec context | Pre-built RAG tools | Exposed via MCP | Tool call accuracy | Lifecycle hooks |
| **Memory** | Conversation history | State persists | Context available | — | Semantic recall | Resource/thread | Eval with memory | Trace memory reads |
| **RAG** | Context augmentation | Step data pipeline | `createVectorQueryTool` | Semantic recall | — | Expose as MCP tool | RAG quality evals | Track retrieval perf |
| **MCP** | External tool access | MCP tool steps | Expose tools via MCP | — | — | — | — | Traced spans |
| **Evals** | Score agent outputs | Score step outputs | Tool call accuracy | Eval with memory | RAG quality scoring | — | — | Score historical traces |
| **Observability** | Trace agent runs | Trace workflow exec | Trace tool calls | Trace memory reads | Track retrieval | Trace MCP calls | Score traces | — |

## Key Interoperability Patterns

1. **Agent + Tools + MCP** — An agent uses tools, some from external MCP servers; the same tools can be exposed via an `MCPServer`.
2. **Workflow + Agents + Evals** — A workflow orchestrates multiple agents; each step can have scorers that evaluate outputs in real time.
3. **Memory + RAG + Semantic Recall** — Memory stores conversation history, RAG injects document context, semantic recall retrieves past messages by meaning.
4. **Observability + Evals** — Traces capture every operation; scorers can evaluate historical traces for batch analysis.
5. **MCP + Tool Approval + Human-in-the-Loop** — MCP tools can require approval, integrating with Mastra's suspend/resume workflows.

## Supported Integrations

| Category | Providers |
|---|---|
| **LLM Providers** | 40+ via model router (OpenAI, Anthropic, Google, Groq, Mistral, Cerebras, etc.) |
| **Vector Stores** | pgvector, Pinecone, Qdrant, MongoDB, Chroma, ElasticSearch, Upstash, LanceDB, LibSQL, DuckDB, and more |
| **Storage** | PostgreSQL, LibSQL, DuckDB, ClickHouse, MongoDB, Redis, DynamoDB, Cloudflare D1/KV, and more |
| **Observability Exporters** | Mastra Platform, OpenTelemetry, Langfuse, Datadog, Sentry, PostHog, Braintrust, LangSmith, and more |
| **MCP Registries** | Smithery, Klavis AI, mcp.run, Composio, Apify, Ampersand |
| **Deployment** | Vercel, Netlify, Cloudflare, AWS Lambda/EC2, Azure, Digital Ocean, Inngest, Temporal |
| **Server Adapters** | Express, Fastify, Hono, Koa, NestJS |

## Feature Composition in This Showcase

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
