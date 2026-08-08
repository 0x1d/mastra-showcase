import { createStep, createWorkflow } from '@mastra/core/workflows';
import { z } from 'zod';

const documentSchema = z.object({
  title: z.string().min(1),
  content: z.string().min(1),
  author: z.string().optional(),
  tags: z.array(z.string()).optional(),
});

const validateDocument = createStep({
  id: 'validate-document',
  description: 'Validates the input document has required fields',
  inputSchema: z.object({
    title: z.string().min(1),
    content: z.string().min(1),
    author: z.string().optional(),
    tags: z.array(z.string()).optional(),
  }),
  outputSchema: z.object({
    title: z.string(),
    content: z.string(),
    author: z.string(),
    tags: z.array(z.string()),
    wordCount: z.number(),
    isValid: z.boolean(),
  }),
  execute: async ({ inputData }) => {
    if (!inputData) {
      throw new Error('Input data not found');
    }

    const wordCount = inputData.content.split(/\s+/).filter(Boolean).length;

    return {
      title: inputData.title,
      content: inputData.content,
      author: inputData.author || 'unknown',
      tags: inputData.tags || [],
      wordCount,
      isValid: wordCount > 0,
    };
  },
});

const analyzeDocument = createStep({
  id: 'analyze-document',
  description: 'Analyzes document content for metadata and readability',
  inputSchema: z.object({
    title: z.string(),
    content: z.string(),
    author: z.string(),
    tags: z.array(z.string()),
    wordCount: z.number(),
    isValid: z.boolean(),
  }),
  outputSchema: z.object({
    title: z.string(),
    content: z.string(),
    author: z.string(),
    tags: z.array(z.string()),
    wordCount: z.number(),
    sentenceCount: z.number(),
    avgWordLength: z.number(),
    contentType: z.enum(['short', 'medium', 'long']),
  }),
  execute: async ({ inputData }) => {
    const doc = inputData;
    const sentences = doc.content.split(/[.!?]+/).filter(Boolean);
    const words = doc.content.split(/\s+/).filter(Boolean);
    const avgWordLength = words.length > 0
      ? words.reduce((sum, w) => sum + w.length, 0) / words.length
      : 0;

    const contentType = doc.wordCount < 100 ? 'short' : doc.wordCount < 500 ? 'medium' : 'long';

    return {
      title: doc.title,
      content: doc.content,
      author: doc.author,
      tags: doc.tags,
      wordCount: doc.wordCount,
      sentenceCount: sentences.length,
      avgWordLength: Math.round(avgWordLength * 10) / 10,
      contentType: contentType as 'short' | 'medium' | 'long',
    };
  },
});

const generateSummary = createStep({
  id: 'generate-summary',
  description: 'Generates a summary of the document',
  inputSchema: z.object({
    title: z.string(),
    content: z.string(),
    author: z.string(),
    tags: z.array(z.string()),
    wordCount: z.number(),
    sentenceCount: z.number(),
    avgWordLength: z.number(),
    contentType: z.enum(['short', 'medium', 'long']),
  }),
  outputSchema: z.object({
    title: z.string(),
    author: z.string(),
    tags: z.array(z.string()),
    summary: z.string(),
    readingTimeMinutes: z.number(),
    contentType: z.enum(['short', 'medium', 'long']),
  }),
  execute: async ({ inputData }) => {
    const doc = inputData;
    const firstParagraph = doc.content.split('\n\n')[0] || doc.content;
    const summary = firstParagraph.length > 200
      ? firstParagraph.substring(0, 200) + '...'
      : firstParagraph;

    const readingTimeMinutes = Math.max(1, Math.ceil(doc.wordCount / 200));

    return {
      title: doc.title,
      author: doc.author,
      tags: doc.tags,
      summary,
      readingTimeMinutes,
      contentType: doc.contentType,
    };
  },
});

const documentWorkflow = createWorkflow({
  id: 'document-workflow',
  inputSchema: documentSchema,
  outputSchema: z.object({
    title: z.string(),
    author: z.string(),
    tags: z.array(z.string()),
    summary: z.string(),
    readingTimeMinutes: z.number(),
    contentType: z.enum(['short', 'medium', 'long']),
  }),
})
  .then(validateDocument)
  .then(analyzeDocument)
  .then(generateSummary);

documentWorkflow.commit();

export { documentWorkflow };
