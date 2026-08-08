
import { Mastra } from '@mastra/core/mastra';
import { MastraEditor } from '@mastra/editor';
import { PinoLogger } from '@mastra/loggers';
import { LibSQLStore, LibSQLVector } from '@mastra/libsql';
import { DuckDBStore } from "@mastra/duckdb";
import { MastraCompositeStore } from '@mastra/core/storage';
import { Observability, MastraStorageExporter, MastraPlatformExporter, SensitiveDataFilter } from '@mastra/observability';
import { weatherWorkflow } from './workflows/weather-workflow';
import { documentWorkflow } from './workflows/document-workflow';
import { orderWorkflow } from './workflows/order-workflow';
import { enrichmentWorkflow } from './workflows/enrichment-workflow';
import { errorHandlingWorkflow } from './workflows/error-handling-workflow';
import { reviewWorkflow } from './workflows/review-workflow';
import { weatherAgent } from './agents/weather-agent';
import { researchAgent } from './agents/research-agent';
import { memoryAgent } from './agents/memory-agent';
import { ragAgent } from './agents/rag-agent';
import { toolCallAppropriatenessScorer, completenessScorer, translationScorer } from './scorers/weather-scorer';

export const mastra = new Mastra({
  workflows: { weatherWorkflow, documentWorkflow, orderWorkflow, enrichmentWorkflow, errorHandlingWorkflow, reviewWorkflow },
  agents: { weatherAgent, researchAgent, memoryAgent, ragAgent },
  scorers: { toolCallAppropriatenessScorer, completenessScorer, translationScorer },
  storage: new MastraCompositeStore({
    id: 'composite-storage',
    default: new LibSQLStore({
      id: "mastra-storage",
      url: "file:./mastra.db",
    }),
    domains: {
      observability: await new DuckDBStore().getStore('observability'),
    }
  }),
  vectors: {
    libsql: new LibSQLVector({
      id: 'mastra-vector',
      url: 'file:./mastra.db',
    }),
  },
  logger: new PinoLogger({
    name: 'Mastra',
    level: 'info',
  }),
  editor: new MastraEditor(),
  observability: new Observability({
    configs: {
      default: {
        serviceName: 'mastra',
        exporters: [
          new MastraStorageExporter(), // Persists observability events to Mastra Storage
          new MastraPlatformExporter(), // Sends observability events to Mastra Platform (if MASTRA_PLATFORM_ACCESS_TOKEN is set)
        ],
        spanOutputProcessors: [
          new SensitiveDataFilter(), // Redacts sensitive data like passwords, tokens, keys
        ],
      },
    },
  }),
});
