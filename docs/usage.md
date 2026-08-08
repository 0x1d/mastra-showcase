# Usage — API, Studio, and Examples

> How to interact with the running showcase: the HTTP API, Mastra Studio, and ready-to-run `curl` examples.

## Mastra Studio

Mastra Studio is an interactive GUI served alongside the API on port 4111. In Docker, the Studio SPA is built with `mastra build --studio` and served via the `MASTRA_STUDIO_PATH` environment variable.

**Studio capabilities:**
- Agent playground — test agents with different messages and memory threads
- Workflow visualization — live status updates during execution
- Time travel debugging — replay individual workflow steps
- Observability dashboards — inspect traces, logs, and metrics
- Scorer management — view evaluation results

Access Studio at: **http://localhost:4111**

## API Endpoints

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

## Examples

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
