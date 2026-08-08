# Mastra AI Framework — Feature Analysis

## Architecture Overview

Mastra is a TypeScript framework for building AI-powered applications and agents. It follows a modular, composable architecture centered around a core `Mastra` class that acts as the application container, wiring together all primitives: agents, workflows, tools, memory, RAG, MCP servers, evals, storage, vector stores, voice, and observability.

### Core Architecture Diagram (conceptual)

```
┌──────────────────────────────────────────────────────────┐
│                      Mastra Instance                      │
│                                                           │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐ │
│  │  Agents   │  │Workflows │  │   MCP    │  │  Evals   │ │
│  │           │  │          │  │ Servers  │  │ (Scorers)│ │
│  └─────┬─────┘  └─────┬────┘  └────┬─────┘  └────┬─────┘ │
│        │              │            │             │        │
│  ┌─────┴──────────────┴────────────┴─────────────┴─────┐ │
│  │                  Core Services                      │ │
│  │  ┌────────┐  ┌────────┐  ┌────────┐  ┌──────────┐ │ │
│  │  │Storage │  │ Vector │  │Memory  │  │Telemetry │ │ │
│  │  │        │  │ Stores │  │        │  │ (Obsrv)  │ │ │
│  │  └────────┘  └────────┘  └────────┘  └──────────┘ │ │
│  └─────────────────────────────────────────────────────┘ │
│                                                           │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐               │
│  │  Tools   │  │  Voice   │  │ Channels │               │
│  │          │  │          │  │(Slack..) │               │
│  └──────────┘  └──────────┘  └──────────┘               │
└──────────────────────────────────────────────────────────┘
                        │
              ┌─────────┴──────────┐
              │                    │
    ┌─────────▼──────┐   ┌────────▼───────┐
    │   Server/API   │   │  Studio (GUI)  │
    │ (Express,Next, │   │  (Agent Editor,│
    │  Hono, etc.)   │   │   Workflow Viz)│
    └────────────────┘   └────────────────┘
```

### Key Design Principles

1. **Primitive-composable**: Agents use tools. Workflows orchestrate agents and steps. MCP servers expose agents/tools/workflows. Evals score agent outputs. Memory threads across conversations.
2. **Model routing via `provider/model`**: Unified string format (`'openai/gpt-5.5'`) routes to 40+ providers through one interface. Embedding models use `ModelRouterEmbeddingModel`.
3. **Storage abstraction**: Multiple backends (PostgreSQL, LibSQL, DuckDB, MongoDB, DynamoDB, etc.) for persistence of threads, messages, and observability data.
4. **Schema-first**: All inputs/outputs use Standard JSON Schema via Zod, Valibot, or ArkType, enabling type inference and runtime validation.
5. **Observability built-in**: Tracing, logging, and metrics are first-class citizens with configurable exporters (Langfuse, Datadog, OpenTelemetry, etc.).

---

## Feature 1: Agents

**Package**: `@mastra/core` (built-in)

### Overview

Agents are autonomous LLM-powered entities that reason about goals, decide which tools to use, and iterate internally until a final answer or stop condition is met. They are defined via the `Agent` class.

### Key Concepts

| Concept | Description |
|---|---|
| **Agent class** | Instantiated with `{ id, name, instructions, model, tools?, memory?, voice?, scorers? }` |
| **Instructions** | System-level prompts defining behavior, personality, and expertise |
| **Model routing** | String format `'provider/model-name'` (e.g., `'openai/gpt-5.5'`) |
| **.generate()** | Returns full response with `text`, `toolCalls`, `toolResults`, `steps`, `usage` |
| **.stream()** | Streams tokens via `textStream`, resolves tool calls and results asynchronously |
| **Structured output** | Agents can return typed objects instead of plain text |
| **Memory** | Attach `Memory` instance for conversation history, observational memory, semantic recall |
| **Tools** | Attach via `tools` object in constructor or dynamically via request context |
| **Scorers** | Attach scorers for live evaluation of outputs |
| **Voice** | Add speech-to-text / text-to-speech capabilities |
| **Guardrails** | Validate and filter inputs/outputs for safety |
| **Processors** | Intercept/transform messages before and after generation (moderation, PII detection, token limiting, etc.) |
| **Agent Approval** | Human-in-the-loop: suspend execution waiting for approval |
| **Supervisor Agents** | Multi-agent orchestration: a supervisor delegates tasks to sub-agents |
| **Goals** | Define objectives agents work toward |
| **Background Tasks** | Long-running agent tasks |
| **Durable Agents** | Stateful agents that persist across restarts |
| **Channels** | Connect agents to Slack, Discord, Telegram, etc. |
| **A2A** | Agent-to-Agent communication protocol |
| **ACP** | Agent Communication Protocol |
| **Signals** | External event triggers (webhooks, CI events) |
| **Networks** | Multi-agent networks (deprecated in favor of supervisor agents) |

### Example

```ts
import { Agent } from '@mastra/core/agent'

export const weatherAgent = new Agent({
  id: 'weather-agent',
  name: 'Weather Agent',
  instructions: 'You are a helpful weather assistant...',
  model: 'openai/gpt-5.5',
  tools: { weatherTool },
})
```

### When to Use Agents

Use agents when tasks are open-ended and steps aren't known in advance. The agent decides which tools to call, how many times to loop, and when to stop.

---

## Feature 2: Workflows

**Package**: `@mastra/core` (built-in)

### Overview

Workflows define complex sequences of tasks with explicit control flow. They use a graph-based execution engine with an intuitive method-chaining syntax: `.then()`, `.branch()`, `.parallel()`, `.foreach()`, `.map()`, `.dountil()`, `.dowhile()`, `.sleep()`, `.sleepUntil()`.

### Key Concepts

| Concept | Description |
|---|---|
| **createStep()** | Build a step with `inputSchema`, `outputSchema`, and `execute` function |
| **createWorkflow()** | Define a workflow with `inputSchema`, `outputSchema`, chained methods, `.commit()` |
| **Control flow** | `.then()` sequencing, `.branch()` conditional paths, `.parallel()` concurrent steps |
| **Workflow State** | Shared state across steps via `stateSchema`, `setState()` |
| **Suspend & Resume** | Pause execution for human input or async operations |
| **Snapshots** | Capture execution state for debugging |
| **Time Travel** | Replay individual steps after a run completes to inspect or retry |
| **Human-in-the-Loop** | Suspend and await user input/approval before resuming |
| **Scheduled Workflows** | Trigger workflows on cron schedules |
| **Error Handling** | Built-in retries, error propagation |
| **Workflow runners** | Deploy to Inngest, Temporal for managed execution |
| **Nested workflows** | Use a workflow as a step in another workflow |
| **Clone workflow** | `cloneWorkflow()` to reuse logic under a new ID |
| **Streaming** | `.stream()` emits events during execution, `.start()` returns final result |

### Example

```ts
import { createWorkflow, createStep } from "@mastra/core/workflows";
import { z } from "zod";

const step1 = createStep({
  id: 'step-1',
  inputSchema: z.object({ message: z.string() }),
  outputSchema: z.object({ formatted: z.string() }),
  execute: async ({ inputData }) => ({
    formatted: inputData.message.toUpperCase()
  }),
});

export const testWorkflow = createWorkflow({
  id: "test-workflow",
  inputSchema: z.object({ message: z.string() }),
  outputSchema: z.object({ output: z.string() })
})
  .then(step1)
  .commit();
```

### When to Use Workflows

Use workflows for tasks that are clearly defined upfront with a specific execution order. They give fine-grained control over data flow and which primitives are called at each stage.

---

## Feature 3: Tools

**Package**: `@mastra/core/tools`

### Overview

Tools extend agent capabilities by allowing interaction with external systems, performing calculations, or accessing data. They are defined via `createTool()` with required `id`, `description`, `inputSchema`, and `execute` function.

### Key Concepts

| Concept | Description |
|---|---|
| **createTool()** | Define a tool with schema validation and execution logic |
| **inputSchema / outputSchema** | Standard JSON Schema (Zod, Valibot, ArkType) |
| **Lifecycle hooks** | `onInputStart`, `onInputDelta`, `onInputAvailable`, `onOutput` |
| **Strict mode** | `strict: true` for exact schema matching on supported providers |
| **toModelOutput** | Transform tool output before sending back to model (text, json, or content with multimodal parts) |
| **transform** | Target-aware transforms for display streams and transcripts |
| **requireApproval** | Require human approval before execution |
| **suspendSchema / resumeSchema** | Define payload structure for suspend/resume flow |
| **MCP annotations** | Describe tool behavior for MCP clients |
| **Execution context** | `requestContext`, `tracingContext`, `abortSignal`, agent/workflow/MCP context |
| **Pre-built tools** | Document chunker, vector query, GraphRAG, code mode, Tavily, Perplexity, Bright Data |

### Example

```ts
import { createTool } from '@mastra/core/tools'
import { z } from 'zod'

export const weatherTool = createTool({
  id: 'get-weather',
  description: 'Get current weather for a location',
  inputSchema: z.object({ location: z.string() }),
  outputSchema: z.object({ output: z.string() }),
  execute: async ({ location }) => ({
    output: `The weather in ${location} is sunny`
  }),
})
```

### How Tools Compose

- Tools are attached to **Agents** (in constructor or dynamically via request context)
- Tools can be used in **Workflow Steps** (call tools from step `execute`)
- Tools can be exposed via **MCP Servers** to external systems
- MCP **Clients** can consume tools from external MCP servers
- Tools support **lifecycle hooks** for streaming, logging, and analytics

---

## Feature 4: Memory

**Package**: `@mastra/memory`

### Overview

Memory enables agents to remember user messages, agent replies, and tool results across interactions. It requires a storage provider for persistence.

### Key Concepts

| Concept | Description |
|---|---|
| **Message History** | Store and retrieve conversation history per `resource` and `thread` |
| **Observational Memory** | Background agents compress old messages into dense observations, keeping context window small |
| **Working Memory** | Persistent, structured user data (names, preferences, goals) |
| **Semantic Recall** | Retrieve relevant past messages based on semantic meaning, not keywords |
| **Multi-user Threads** | Share one thread between multiple users |
| **Memory Processors** | Filter, trim, or prioritize content when memory exceeds context limits |
| **Thread isolation** | Each thread has an owner (`resourceId`) |
| **Multi-agent memory** | Sub-agents inherit memory from supervisors; memory can be shared via consistent `resourceId` / `threadId` |
| **Storage backends** | LibSQL, PostgreSQL, DuckDB, ClickHouse, MongoDB, etc. |

### Example

```ts
import { Memory } from '@mastra/memory'

export const memoryAgent = new Agent({
  id: 'memory-agent',
  memory: new Memory({
    options: { lastMessages: 20, observationalMemory: true },
  }),
})

// Use with resource and thread identifiers
const response = await memoryAgent.generate('What is my favorite color?', {
  memory: { resource: 'user-123', thread: 'conversation-123' },
})
```

---

## Feature 5: RAG (Retrieval-Augmented Generation)

**Package**: `@mastra/rag`

### Overview

RAG enhances LLM outputs by incorporating relevant context from user data sources. Mastra provides standardized APIs for document processing, embedding, vector storage, and retrieval.

### Key Concepts

| Concept | Description |
|---|---|
| **MDocument** | Document class for text processing and chunking |
| **Chunking strategies** | Recursive, sliding window, etc. |
| **Embedding** | Via `ModelRouterEmbeddingModel` or `ai` SDK's `embedMany` |
| **Vector stores** | pgvector, Pinecone, Qdrant, MongoDB, Chroma, ElasticSearch, Upstash, LanceDB, etc. |
| **Retrieval** | Vector similarity search with metadata filtering |
| **Reranking** | `rerank()` and `rerankWithScorer()` for improving retrieval quality |
| **GraphRAG** | Graph-based RAG for relationship-aware retrieval |
| **Pre-built tools** | `createVectorQueryTool()`, `createDocumentChunkerTool()`, `createGraphRAGTool()` |

### Example

```ts
import { MDocument } from '@mastra/rag'

const doc = MDocument.fromText(`Your document text here...`)
const chunks = await doc.chunk({ strategy: 'recursive', size: 512, overlap: 50 })
// Generate embeddings, store in vector DB, query at runtime
```

### How RAG Composes

- RAG pipeline output feeds into **Agents** as context
- Pre-built RAG **Tools** can be attached to agents
- RAG results can be used in **Workflow Steps**
- Vector stores integrate with **Observability** for tracking retrieval performance

---

## Feature 6: MCP (Model Context Protocol)

**Package**: `@mastra/mcp`

### Overview

Mastra supports the Model Context Protocol (MCP) as both a client and server, serving as a universal plugin system for connecting AI agents to external tools and resources.

### Key Concepts

| Concept | Description |
|---|---|
| **MCPClient** | Connects to external MCP servers to access tools, resources, and prompts |
| **MCPServer** | Exposes Mastra agents, tools, workflows via MCP interface |
| **Static tools** | `mcp.listTools()` — fixed at agent initialization |
| **Dynamic tools** | `mcp.listToolsets()` — per-request, per-user tool configuration |
| **Tool Approval** | `requireToolApproval` for human-in-the-loop MCP tool execution |
| **MCP Apps** | Interactive HTML UIs served via MCP Apps extension, rendered in Studio |
| **MCP Registries** | Smithery, Klavis AI, mcp.run, Composio, Apify, Ampersand |
| **Transport** | stdio (local packages via npx) and HTTP/SSE (remote endpoints) |

### Example

```ts
// Client
import { MCPClient } from '@mastra/mcp'
const mcp = new MCPClient({
  servers: {
    wikipedia: { command: 'npx', args: ['-y', 'wikipedia-mcp'] },
  },
})

// Server
import { MCPServer } from '@mastra/mcp'
export const server = new MCPServer({
  id: 'my-server',
  name: 'My Server',
  version: '1.0.0',
  agents: { myAgent },
  tools: { myTool },
  workflows: { myWorkflow },
})
```

### How MCP Composes

- **Agents** consume tools from MCP servers
- **MCPServer** can expose agents, tools, and workflows to any MCP-compatible client
- **Tool Approval** integrates with human-in-the-loop workflow patterns
- **MCP Apps** render in Studio for interactive tool UIs

---

## Feature 7: Evals

**Package**: `@mastra/evals`

### Overview

Scorers provide quantifiable metrics for measuring agent quality. They evaluate non-deterministic AI outputs using model-graded, rule-based, and statistical methods. Scorers return numerical scores (typically 0-1) that quantify how well outputs meet evaluation criteria.

### Key Concepts

| Concept | Description |
|---|---|
| **Built-in Scorers** | Answer Relevancy, Answer Similarity, Bias, Completeness, Content Similarity, Context Precision, Context Relevance, Faithfulness, Hallucination, Keyword Coverage, Noise Sensitivity, Prompt Alignment, Rubric, Textual Difference, Tone Consistency, Tool Call Accuracy, Toxicity, Trajectory Accuracy |
| **Custom Scorers** | Define custom scorers with `createScorer()` |
| **Live Evaluations** | Real-time scoring as agents and workflows operate |
| **Sampling Control** | `sampling.rate` (0-1) controls what percentage of outputs get scored |
| **Trace Evaluations** | Score historical traces from agent interactions |
| **Gates & Verdicts** | Enforce hard requirements and quality thresholds with pass/fail decisions |
| **Quick Checks** | Fast, deterministic assertions on text and tool usage |
| **Datasets & Experiments** | Create datasets, run experiments, compare results across versions |
| **CI Integration** | Run scorers in CI/CD pipelines |
| **Storage** | Results stored in `mastra_scorers` table automatically |

### Example

```ts
import { Agent } from '@mastra/core/agent'
import { createAnswerRelevancyScorer, createToxicityScorer } from '@mastra/evals/scorers/prebuilt'

export const evaluatedAgent = new Agent({
  id: 'evaluated-agent',
  scorers: {
    relevancy: {
      scorer: createAnswerRelevancyScorer({ model: 'openai/gpt-5-mini' }),
      sampling: { type: 'ratio', rate: 0.5 },
    },
    safety: {
      scorer: createToxicityScorer({ model: 'openai/gpt-5-mini' }),
      sampling: { type: 'ratio', rate: 1 },
    },
  },
})
```

### How Evals Compose

- **Scorers** can be attached to **Agents** (live evaluation on every generation)
- **Scorers** can be attached to **Workflow Steps** (evaluate outputs at specific points)
- **Trace scoring** works with **Observability** to evaluate historical runs
- **Datasets** store test cases; **Experiments** compare agent versions
- Results integrate with **Studio** for visualization

---

## Feature 8: Observability

**Package**: `@mastra/observability`

### Overview

Mastra's observability system captures three complementary signals: **tracing**, **logging**, and **metrics**. All share correlation IDs (trace ID, span ID, entity type, entity name) for cross-referencing.

### Key Concepts

| Concept | Description |
|---|---|
| **Tracing** | Hierarchical timeline of spans capturing inputs/outputs/token usage/timing for every agent run, workflow step, tool call, and model interaction |
| **Logging** | Structured logs correlated to traces automatically |
| **Metrics** | Duration, token usage, and cost data extracted from traces automatically |
| **Exporters** | Mastra Storage, Mastra Platform, OpenTelemetry, Langfuse, Datadog, Sentry, PostHog, Arize, Braintrust, LangSmith, Laminar, Arthur |
| **Bridges** | OpenTelemetry bridge, Datadog bridge |
| **Processors** | SensitiveDataFilter for redacting PII/keys/tokens from spans |
| **Storage backends** | DuckDB (dev), ClickHouse (prod), LibSQL, etc. |
| **Studio** | Built-in UI for inspecting traces, logs, and metrics |
| **Automatic Metrics** | Duration, token counts, and cost estimates derived without extra code |

### Example

```ts
import { Mastra } from '@mastra/core/mastra'
import { Observability, MastraStorageExporter, SensitiveDataFilter } from '@mastra/observability'

export const mastra = new Mastra({
  storage: new LibSQLStore({ url: 'file:./mastra.db' }),
  observability: new Observability({
    configs: {
      default: {
        serviceName: 'mastra',
        exporters: [new MastraStorageExporter()],
        spanOutputProcessors: [new SensitiveDataFilter()],
      },
    },
  }),
})
```

### How Observability Composes

- Configured once on the **Mastra instance** — all agents, workflows, tools automatically emit traces
- **Logging** is automatically correlated with traces
- **Metrics** are derived from traces without additional instrumentation
- **Exporters** send data to external platforms (Langfuse, Datadog, etc.)
- **Studio** provides a visual interface for all observability data
- **Evals** can score historical traces

---

## Feature Composition Matrix

| Feature | Agents | Workflows | Tools | Memory | RAG | MCP | Evals | Observability |
|---|---|---|---|---|---|---|---|---|
| **Agents** | — | Call agents from steps | Agents use tools | Attach memory | Consume RAG context | Consume MCP tools | Attach scorers | Auto-traced |
| **Workflows** | Orchestrate agents | — | Steps call tools | Steps access memory | Steps can RAG | Steps can use MCP | Score step outputs | Auto-traced |
| **Tools** | Extend agent ability | Used in step exec | — | Tools have exec context | Pre-built RAG tools | Exposed via MCP | Tool call accuracy | Lifecycle hooks |
| **Memory** | Conversation history | State persists | Context available | — | Semantic recall | Resource/thread | Eval with memory | Trace memory reads |
| **RAG** | Context augmentation | Step data pipeline | createVectorQueryTool | Semantic recall | — | Expose as MCP tool | RAG quality evals | Track retrieval perf |
| **MCP** | External tool access | MCP tool steps | Expose tools via MCP | — | — | — | — | Traced spans |
| **Evals** | Score agent outputs | Score step outputs | Tool call accuracy | Eval with memory | RAG quality scoring | — | — | Score historical traces |
| **Observability** | Trace agent runs | Trace workflow exec | Trace tool calls | Trace memory reads | Track retrieval | Trace MCP calls | Score traces | — |

## Feature Interoperability: Key Patterns

1. **Agent + Tools + MCP**: An agent uses tools, some of which come from external MCP servers. The same tools can be exposed via an MCPServer for other systems.
2. **Workflow + Agents + Evals**: A workflow orchestrates multiple agents, and each step can have scorers that evaluate outputs in real time.
3. **Memory + RAG + Semantic Recall**: Memory stores conversation history, RAG injects relevant document context, and semantic recall retrieves past messages by meaning.
4. **Observability + Evals**: Traces capture every operation; scorers can evaluate historical traces for batch analysis and regression detection.
5. **MCP + Tool Approval + Human-in-the-Loop**: MCP tools can require approval, integrating with Mastra's suspend/resume workflow for human review.
6. **Voice + Agents + Channels**: Voice-enabled agents can operate over Slack/Discord channels with speech-to-text and text-to-speech.

## Supported Integrations

| Category | Providers |
|---|---|
| **LLM Providers** | 40+ via model router (OpenAI, Anthropic, Google, Groq, Mistral, Cerebras, etc.) |
| **Vector Stores** | pgvector, Pinecone, Qdrant, MongoDB, Chroma, ElasticSearch, Upstash, LanceDB, Astra, Couchbase, OpenSearch, Turbopuffer, S3, Cloudflare Vectorize, Convex, LibSQL, DuckDB |
| **Storage** | PostgreSQL, LibSQL, DuckDB, ClickHouse, MongoDB, MSSQL, DynamoDB, Redis, Upstash, Cloudflare D1/KV, Google Spanner, Aurora DSQL, Convex, LanceDB |
| **Voice** | OpenAI Realtime, ElevenLabs, Deepgram, Google, Azure, AWS Nova Sonic, Cloudflare, Murf, PlayAI, Speechify, Sarvam, Inworld, xAI Realtime |
| **Observability Exporters** | Langfuse, Datadog, Sentry, PostHog, OpenTelemetry, Arize, Braintrust, LangSmith, Laminar, Arthur, Mastra Platform |
| **MCP Registries** | Smithery, Klavis AI, mcp.run, Composio, Apify, Ampersand |
| **Deployment** | Vercel, Netlify, Cloudflare, AWS Lambda, EC2, Azure, Digital Ocean, Inngest, Temporal |
| **Auth** | Auth0, Clerk, Firebase, Google, Supabase, Better Auth, Okta, WorkOS, JWT |
| **Channel Providers** | Slack, Discord, Telegram |
| **Server Adapters** | Express, Fastify, Hono, Koa, NestJS |

## Studio

Mastra Studio is an interactive GUI for building, testing, and managing agents, workflows, tools, and scorers. It provides:
- Agent playground for testing with different messages
- Workflow visualization with live status updates
- Time travel debugging for workflow runs
- Observability dashboards for traces, logs, and metrics
- Scorer management and trace scoring
- Agent Builder for no-code agent creation (Enterprise)
- Editor for tools, prompts, and workspace management
