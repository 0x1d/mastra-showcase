# Code Walkthroughs

> Annotated examples of how each component is implemented in this showcase.

## Mastra Instance Configuration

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

## Weather Agent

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

## Weather Tool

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

## Research Agent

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

## Memory Agent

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

## RAG Agent & Tools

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

## Weather Workflow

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

## Order Workflow (Branching)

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

## Enrichment Workflow (Parallel)

Demonstrates concurrent step execution with `.parallel()`:

```typescript
// src/mastra/workflows/enrichment-workflow.ts
const enrichmentWorkflow = createWorkflow({ id: 'enrichment-workflow', /* schemas */ })
  .then(lookupEntity)
  .parallel([fetchSocialStats, fetchFinancialData, fetchGeolocation])
  .then(mergeEnrichment);
```

## Review Workflow (Human-in-the-Loop)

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

## Scorers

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
