import { createTool } from '@mastra/core/tools';
import { z } from 'zod';

interface SearchResult {
  title: string;
  url: string;
  snippet: string;
}

const mockSearchDatabase: Record<string, SearchResult[]> = {
  'mastra ai framework': [
    { title: 'Mastra AI Framework Docs', url: 'https://mastra.ai/docs', snippet: 'Mastra is a TypeScript framework for building AI-powered applications with agents, workflows, and RAG.' },
    { title: 'Getting Started with Mastra', url: 'https://mastra.ai/docs/getting-started', snippet: 'Learn how to set up your first Mastra project with agents and tools.' },
    { title: 'Mastra Agent Guide', url: 'https://mastra.ai/docs/agents', snippet: 'Create and configure AI agents with custom tools, memory, and RAG capabilities.' },
  ],
  'typescript best practices': [
    { title: 'TypeScript Handbook', url: 'https://typescriptlang.org/docs/handbook', snippet: 'The TypeScript Handbook provides comprehensive guides on type system features.' },
    { title: 'TypeScript Style Guide', url: 'https://ts.dev/style', snippet: 'Google TypeScript Style Guide with best practices for large-scale applications.' },
  ],
  'web development': [
    { title: 'MDN Web Docs', url: 'https://developer.mozilla.org', snippet: 'Comprehensive web development documentation covering HTML, CSS, and JavaScript.' },
    { title: 'Web.dev by Google', url: 'https://web.dev', snippet: 'Guidance and tools for building modern web experiences.' },
  ],
};

export const searchTool = createTool({
  id: 'web-search',
  description: 'Search the web for information on a given query. Returns relevant results with titles, URLs, and snippets.',
  inputSchema: z.object({
    query: z.string().describe('The search query to look up'),
    maxResults: z.number().default(3).describe('Maximum number of search results to return'),
  }),
  outputSchema: z.object({
    results: z.array(z.object({
      title: z.string(),
      url: z.string(),
      snippet: z.string(),
    })),
    totalFound: z.number(),
  }),
  execute: async ({ query, maxResults }) => {
    const lowerQuery = query.toLowerCase();
    const matchedKey = Object.keys(mockSearchDatabase).find(key =>
      lowerQuery.includes(key) || key.includes(lowerQuery)
    );
    const allResults = matchedKey ? mockSearchDatabase[matchedKey] : [
      { title: `Results for "${query}"`, url: '#', snippet: `This is a simulated search result for: ${query}. In production, this would call a real search API.` },
    ];
    const results = allResults.slice(0, maxResults);
    return { results, totalFound: allResults.length };
  },
});

export const summarizeTool = createTool({
  id: 'summarize-text',
  description: 'Summarize a given text into a concise summary with key points and word count.',
  inputSchema: z.object({
    text: z.string().describe('The text to summarize'),
    maxLength: z.number().default(100).describe('Maximum length of the summary in words'),
  }),
  outputSchema: z.object({
    summary: z.string(),
    keyPoints: z.array(z.string()),
    originalWordCount: z.number(),
    summaryWordCount: z.number(),
  }),
  execute: async ({ text, maxLength }) => {
    const words = text.split(/\s+/);
    const originalWordCount = words.length;
    const summaryWords = words.slice(0, maxLength);
    const summary = summaryWords.join(' ') + (words.length > maxLength ? '...' : '');
    const sentences = text.match(/[^.!?]+[.!?]+/g) || [];
    const keyPoints = sentences.slice(0, 3).map(s => s.trim());

    return {
      summary,
      keyPoints,
      originalWordCount,
      summaryWordCount: summaryWords.length,
    };
  },
});

export const extractEntitiesTool = createTool({
  id: 'extract-entities',
  description: 'Extract named entities (people, organizations, locations, dates) from text using pattern matching.',
  inputSchema: z.object({
    text: z.string().describe('The text to extract entities from'),
  }),
  outputSchema: z.object({
    entities: z.array(z.object({
      name: z.string(),
      type: z.enum(['person', 'organization', 'location', 'date', 'other']),
      mentions: z.number(),
    })),
  }),
  execute: async ({ text }) => {
    const entityPatterns: Array<{ pattern: RegExp; type: 'person' | 'organization' | 'location' | 'date' | 'other' }> = [
      { pattern: /\b[A-Z][a-z]+ [A-Z][a-z]+\b/g, type: 'person' },
      { pattern: /\b[A-Z][a-z]+ (Inc|Corp|LLC|Ltd|Tech|AI|Systems)\b/g, type: 'organization' },
      { pattern: /\b(New York|London|Tokyo|Paris|Berlin|San Francisco|Sydney|Toronto)\b/g, type: 'location' },
      { pattern: /\b\d{4}-\d{2}-\d{2}\b/g, type: 'date' },
      { pattern: /\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},?\s+\d{4}\b/g, type: 'date' },
    ];

    const entityMap = new Map<string, { name: string; type: 'person' | 'organization' | 'location' | 'date' | 'other'; count: number }>();

    for (const { pattern, type } of entityPatterns) {
      const matches = text.matchAll(pattern);
      for (const match of matches) {
        const existing = entityMap.get(match[0]);
        if (existing) {
          existing.count++;
        } else {
          entityMap.set(match[0], { name: match[0], type, count: 1 });
        }
      }
    }

    const entities = Array.from(entityMap.values()).map(({ name, type, count }) => ({
      name,
      type,
      mentions: count,
    }));

    if (entities.length === 0) {
      entities.push({ name: 'No entities found', type: 'other', mentions: 0 });
    }

    return { entities };
  },
});
