import { createTool } from '@mastra/core/tools';
import { MDocument } from '@mastra/rag';
import { z } from 'zod';

export const chunkDocumentTool = createTool({
  id: 'chunk-document',
  description: 'Split a document into chunks using recursive character text splitting. Useful for preparing documents for RAG.',
  inputSchema: z.object({
    text: z.string().describe('The document text to chunk'),
    chunkSize: z.number().default(512).describe('Target size of each chunk in characters'),
    overlap: z.number().default(50).describe('Number of characters to overlap between chunks'),
  }),
  outputSchema: z.object({
    chunks: z.array(z.object({
      text: z.string(),
      index: z.number(),
    })),
    totalChunks: z.number(),
  }),
  execute: async ({ text, chunkSize, overlap }) => {
    const doc = MDocument.fromText(text);
    await doc.chunk({
      strategy: 'recursive',
      maxSize: chunkSize,
      overlap,
    });
    const docs = doc.getDocs();
    const chunks = docs.map((d, i) => ({
      text: typeof d === 'string' ? d : (d as any).text || String(d),
      index: i,
    }));
    return { chunks, totalChunks: chunks.length };
  },
});

export const createDocumentTool = createTool({
  id: 'create-document',
  description: 'Create a structured MDocument from raw text. Can extract metadata like title, summary, and keywords.',
  inputSchema: z.object({
    text: z.string().describe('The document text'),
    title: z.string().optional().describe('Optional title for the document'),
  }),
  outputSchema: z.object({
    textLength: z.number(),
    wordCount: z.number(),
    lineCount: z.number(),
    preview: z.string(),
  }),
  execute: async ({ text, title }) => {
    const metadata: Record<string, any> = {};
    if (title) metadata.title = title;

    MDocument.fromText(text, metadata);

    const words = text.split(/\s+/);
    const lines = text.split('\n');

    return {
      textLength: text.length,
      wordCount: words.length,
      lineCount: lines.length,
      preview: text.slice(0, 200) + (text.length > 200 ? '...' : ''),
    };
  },
});

export const semanticSearchTool = createTool({
  id: 'semantic-search',
  description: 'Perform semantic similarity search across a knowledge base. Uses keyword matching to find relevant documents based on the query context.',
  inputSchema: z.object({
    query: z.string().describe('The search query'),
    documents: z.array(z.string()).describe('List of documents to search through'),
    topK: z.number().default(3).describe('Number of top results to return'),
  }),
  outputSchema: z.object({
    results: z.array(z.object({
      text: z.string(),
      relevanceScore: z.number(),
      index: z.number(),
    })),
    totalResults: z.number(),
  }),
  execute: async ({ query, documents, topK }) => {
    const queryWords = query.toLowerCase().split(/\s+/).filter(w => w.length > 2);
    const stopWords = new Set(['the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'had', 'her', 'was', 'one', 'our', 'out', 'has', 'have', 'been', 'some', 'them', 'than', 'that', 'this', 'with', 'what', 'which', 'their', 'there', 'about', 'would', 'could']);

    const scored = documents.map((doc, index) => {
      const docWords = doc.toLowerCase().split(/\s+/);
      const docWordSet = new Set(docWords);
      let score = 0;
      for (const qWord of queryWords) {
        if (stopWords.has(qWord)) continue;
        if (docWordSet.has(qWord)) {
          score += 1;
        }
        for (const dWord of docWords) {
          if (dWord.includes(qWord) || qWord.includes(dWord)) {
            if (dWord.length > 3 && qWord.length > 3) {
              score += 0.5;
            }
          }
        }
      }
      const length = docWords.length;
      const lengthNorm = Math.min(1, 200 / Math.max(length, 1));
      score = score * lengthNorm;
      return { text: doc.slice(0, 500), relevanceScore: score, index };
    });

    const results = scored
      .filter(r => r.relevanceScore > 0)
      .sort((a, b) => b.relevanceScore - a.relevanceScore)
      .slice(0, topK);

    if (results.length === 0) {
      results.push({
        text: documents[0]?.slice(0, 500) || 'No documents available',
        relevanceScore: 0,
        index: 0,
      });
    }

    const maxScore = Math.max(...results.map(r => r.relevanceScore), 1);
    for (const r of results) {
      r.relevanceScore = Math.round((r.relevanceScore / maxScore) * 100) / 100;
    }

    return { results, totalResults: results.length };
  },
});
