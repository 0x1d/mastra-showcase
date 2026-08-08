# Features Deep-Dive

> Implementation details for every Mastra feature demonstrated in this showcase. For the high-level overview, see the [README](../README.md).

## 1. Agents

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

See [Code Walkthroughs](code-walkthroughs.md) and the [official agents docs](https://mastra.ai/docs/agents).

## 2. Workflows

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

See [Code Walkthroughs](code-walkthroughs.md) and the [official workflows docs](https://mastra.ai/docs/workflows).

## 3. Tools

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
- Tools follow the same schema pattern used by **MCP** tool exposure

See [Code Walkthroughs](code-walkthroughs.md) and the [official tools docs](https://mastra.ai/docs/tools).

## 4. Memory

**Package:** `@mastra/memory` | **Showcase files:** `src/mastra/agents/memory-agent.ts`, `research-agent.ts`, `rag-agent.ts`

Memory enables agents to remember conversations, user preferences, and observations across interactions. Requires a storage provider (LibSQL in this showcase).

| Memory Feature | Agent | Configuration |
|---|---|---|
| **Conversation History** | All memory-enabled agents | `lastMessages: 20–50` |
| **Working Memory** | memory-agent, research-agent | Structured templates for user profile and research context |
| **Observational Memory** | memory-agent | Background compression with configurable token thresholds |
| **Semantic Recall** | Disabled in showcase | Requires Mastra instance at Memory creation time (see note below) |

> **Implementation note:** `semanticRecall` is disabled in agent Memory configurations because Memory instances are created at module scope before the Mastra instance (with its LibSQLVector store) exists. The Mastra config in `src/mastra/index.ts` registers `LibSQLVector` for future semantic recall support once Memory is instantiated post-Mastra initialization.

See [Code Walkthroughs](code-walkthroughs.md) and the [official memory docs](https://mastra.ai/docs/memory).

## 5. RAG (Retrieval-Augmented Generation)

**Package:** `@mastra/rag` | **Showcase files:** `src/mastra/tools/rag-tools.ts`, `src/mastra/agents/rag-agent.ts`

RAG enhances LLM outputs by incorporating relevant context from user data. This showcase demonstrates the document processing pipeline using Mastra's `MDocument` class.

| RAG Stage | Tool | Implementation |
|---|---|---|
| **Document creation** | `create-document` | `MDocument.fromText()` with metadata |
| **Chunking** | `chunk-document` | Recursive strategy with configurable size/overlap |
| **Retrieval** | `semantic-search` | Keyword-based similarity scoring (production would use vector embeddings) |
| **Generation** | rag-agent | Agent synthesizes retrieved context into grounded answers |

The RAG agent orchestrates all three tools: it searches the knowledge base, chunks documents when needed, and cites sources in responses.

See [Code Walkthroughs](code-walkthroughs.md) and the [official RAG docs](https://mastra.ai/docs/rag).

## 6. MCP (Model Context Protocol)

**Package:** `@mastra/mcp`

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

## 7. Evals

**Package:** `@mastra/evals` | **Showcase files:** `src/mastra/scorers/weather-scorer.ts`, `src/mastra/agents/weather-agent.ts`

Scorers provide quantifiable metrics for measuring agent quality. This showcase attaches three scorers to the weather agent with 100% sampling rate.

| Scorer | Type | Purpose |
|---|---|---|
| **Tool Call Accuracy** | Prebuilt (`createToolCallAccuracyScorerCode`) | Validates weather tool was called correctly |
| **Completeness** | Prebuilt (`createCompletenessScorer`) | Checks response completeness |
| **Translation Quality** | Custom LLM-judged (`createScorer`) | Evaluates non-English location translation |

Custom scorers use a pipeline: `.preprocess()` → `.analyze()` → `.generateScore()` → `.generateReason()`, with an LLM judge for the analysis step.

See [Code Walkthroughs](code-walkthroughs.md) and the [official evals docs](https://mastra.ai/docs/evals).

## 8. Observability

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

See the [official observability docs](https://mastra.ai/docs/observability).
