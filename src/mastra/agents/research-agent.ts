import { Agent } from '@mastra/core/agent';
import { Memory } from '@mastra/memory';
import { searchTool, summarizeTool, extractEntitiesTool } from '../tools/research-tools';

export const researchAgent = new Agent({
  id: 'research-agent',
  name: 'Research Agent',
  instructions: `You are a Research Agent specialized in gathering, analyzing, and summarizing information.

Your capabilities:
- Search for information using the web search tool
- Summarize long texts into concise summaries with key points
- Extract entities (people, organizations, locations, dates) from text
- Maintain conversation context across multiple queries

When researching a topic:
1. Start by searching for relevant information
2. Read through the results and identify key insights
3. Use the summarize tool on important findings
4. Extract key entities for structured understanding
5. Present findings in a clear, organized manner

Keep responses well-structured with sections for:
- Summary
- Key Findings
- Sources
- Entities Found (when applicable)`,
  model: 'openai/gpt-5-mini',
  tools: {
    searchTool,
    summarizeTool,
    extractEntitiesTool,
  },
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
