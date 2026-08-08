import { createStep, createWorkflow } from '@mastra/core/workflows';
import { z } from 'zod';

const prepareContent = createStep({
  id: 'prepare-content',
  description: 'Prepares content for human review',
  inputSchema: z.object({
    title: z.string(),
    body: z.string(),
    author: z.string(),
    contentType: z.enum(['article', 'post', 'comment']),
  }),
  outputSchema: z.object({
    title: z.string(),
    body: z.string(),
    author: z.string(),
    contentType: z.enum(['article', 'post', 'comment']),
    contentLength: z.number(),
    reviewId: z.string(),
  }),
  execute: async ({ inputData }) => {
    if (!inputData) {
      throw new Error('Input data not found');
    }

    return {
      title: inputData.title,
      body: inputData.body,
      author: inputData.author,
      contentType: inputData.contentType,
      contentLength: inputData.body.length,
      reviewId: `REV-${Date.now()}`,
    };
  },
});

const requestHumanReview = createStep({
  id: 'request-human-review',
  description: 'Suspends workflow for human review approval',
  inputSchema: z.object({
    title: z.string(),
    body: z.string(),
    author: z.string(),
    contentType: z.enum(['article', 'post', 'comment']),
    contentLength: z.number(),
    reviewId: z.string(),
  }),
  outputSchema: z.object({
    title: z.string(),
    author: z.string(),
    contentType: z.enum(['article', 'post', 'comment']),
    reviewId: z.string(),
    reviewDecision: z.string(),
  }),
  resumeSchema: z.object({
    approved: z.boolean(),
    reviewerNotes: z.string().optional(),
  }),
  execute: async ({ inputData, suspend }) => {
    const suspendPayload = {
      reviewId: inputData.reviewId,
      title: inputData.title,
      author: inputData.author,
      contentType: inputData.contentType,
      contentLength: inputData.contentLength,
      message: `Please review "${inputData.title}" by ${inputData.author}`,
    };

    await suspend(suspendPayload, {
      resumeLabel: 'review-decision',
    });

    return {
      title: inputData.title,
      author: inputData.author,
      contentType: inputData.contentType,
      reviewId: inputData.reviewId,
      reviewDecision: 'pending',
    };
  },
});

const processReviewDecision = createStep({
  id: 'process-review-decision',
  description: 'Processes the human review decision',
  inputSchema: z.object({
    title: z.string(),
    author: z.string(),
    contentType: z.enum(['article', 'post', 'comment']),
    reviewId: z.string(),
    reviewDecision: z.string(),
  }),
  outputSchema: z.object({
    reviewId: z.string(),
    title: z.string(),
    status: z.enum(['approved', 'rejected', 'changes_requested']),
    reviewerNotes: z.string().optional(),
    finalizedAt: z.string(),
  }),
  execute: async ({ inputData, resumeData }) => {
    const resume = resumeData as { approved: boolean; reviewerNotes?: string } | undefined;

    if (!resume) {
      throw new Error('Resume data not found - review was not completed');
    }

    const status = resume.approved ? 'approved' : 'rejected';

    return {
      reviewId: inputData.reviewId,
      title: inputData.title,
      status: status as 'approved' | 'rejected' | 'changes_requested',
      reviewerNotes: resume.reviewerNotes,
      finalizedAt: new Date().toISOString(),
    };
  },
});

const reviewWorkflow = createWorkflow({
  id: 'review-workflow',
  inputSchema: z.object({
    title: z.string(),
    body: z.string(),
    author: z.string(),
    contentType: z.enum(['article', 'post', 'comment']),
  }),
  outputSchema: z.object({
    reviewId: z.string(),
    title: z.string(),
    status: z.enum(['approved', 'rejected', 'changes_requested']),
    reviewerNotes: z.string().optional(),
    finalizedAt: z.string(),
  }),
})
  .then(prepareContent)
  .then(requestHumanReview)
  .then(processReviewDecision);

reviewWorkflow.commit();

export { reviewWorkflow };
