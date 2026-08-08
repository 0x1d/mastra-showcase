import { createStep, createWorkflow } from '@mastra/core/workflows';
import { z } from 'zod';

const delay = (ms: number) => new Promise<void>(resolve => setTimeout(() => resolve(), ms));

const fetchData = createStep({
  id: 'fetch-data',
  description: 'Fetches data from an external source with retry support',
  inputSchema: z.object({
    source: z.enum(['api', 'database', 'file']),
    query: z.string(),
    simulateError: z.boolean().optional(),
  }),
  outputSchema: z.object({
    source: z.enum(['api', 'database', 'file']),
    records: z.array(z.record(z.string(), z.unknown())),
    recordCount: z.number(),
  }),
  retries: 3,
  execute: async ({ inputData }) => {
    await delay(50);

    if (inputData.simulateError) {
      throw new Error(`Simulated fetch error from source: ${inputData.source}`);
    }

    const mockRecords = [
      { id: '1', value: 'alpha', status: 'active' },
      { id: '2', value: 'beta', status: 'active' },
      { id: '3', value: 'gamma', status: 'inactive' },
    ];

    return {
      source: inputData.source,
      records: mockRecords,
      recordCount: mockRecords.length,
    };
  },
});

const validateData = createStep({
  id: 'validate-data',
  description: 'Validates fetched data quality',
  inputSchema: z.object({
    source: z.enum(['api', 'database', 'file']),
    records: z.array(z.record(z.string(), z.unknown())),
    recordCount: z.number(),
  }),
  outputSchema: z.object({
    isValid: z.boolean(),
    source: z.enum(['api', 'database', 'file']),
    validRecords: z.array(z.record(z.string(), z.unknown())),
    invalidCount: z.number(),
    errorMessage: z.string().optional(),
  }),
  execute: async ({ inputData }) => {
    const records = inputData.records as Array<Record<string, unknown>>;
    const invalidRecords = records.filter(r => r.status === 'inactive');

    if (invalidRecords.length === records.length) {
      return {
        isValid: false,
        source: inputData.source,
        validRecords: [],
        invalidCount: invalidRecords.length,
        errorMessage: 'All records are inactive or invalid',
      };
    }

    const validRecords = records.filter(r => r.status === 'active');

    return {
      isValid: validRecords.length > 0,
      source: inputData.source,
      validRecords,
      invalidCount: invalidRecords.length,
    };
  },
});

const processValidData = createStep({
  id: 'process-valid-data',
  description: 'Processes valid data records',
  inputSchema: z.object({
    isValid: z.boolean(),
    source: z.enum(['api', 'database', 'file']),
    validRecords: z.array(z.record(z.string(), z.unknown())),
    invalidCount: z.number(),
    errorMessage: z.string().optional(),
  }),
  outputSchema: z.object({
    processedCount: z.number(),
    transformedRecords: z.array(z.object({
      id: z.string(),
      value: z.string(),
      transformed: z.boolean(),
    })),
  }),
  execute: async ({ inputData }) => {
    const transformed = (inputData.validRecords as Array<Record<string, string>>).map(r => ({
      id: r.id,
      value: r.value,
      transformed: true,
    }));

    return {
      processedCount: transformed.length,
      transformedRecords: transformed,
    };
  },
});

const handleDataError = createStep({
  id: 'handle-data-error',
  description: 'Handles data validation errors with fallback',
  inputSchema: z.object({
    isValid: z.boolean(),
    source: z.enum(['api', 'database', 'file']),
    validRecords: z.array(z.record(z.string(), z.unknown())),
    invalidCount: z.number(),
    errorMessage: z.string().optional(),
  }),
  outputSchema: z.object({
    recovered: z.boolean(),
    fallbackUsed: z.boolean(),
    error: z.string(),
    processedCount: z.number(),
    transformedRecords: z.array(z.object({
      id: z.string(),
      value: z.string(),
      transformed: z.boolean(),
    })),
  }),
  execute: async ({ inputData }) => {
    return {
      recovered: true,
      fallbackUsed: true,
      error: inputData.errorMessage || 'Unknown validation error',
      processedCount: 0,
      transformedRecords: [],
    };
  },
});

const reportResult = createStep({
  id: 'report-result',
  description: 'Reports the final processing result',
  inputSchema: z.object({
    'process-valid-data': z.object({
      processedCount: z.number(),
      transformedRecords: z.array(z.object({
        id: z.string(),
        value: z.string(),
        transformed: z.boolean(),
      })),
    }).optional(),
    'handle-data-error': z.object({
      recovered: z.boolean(),
      fallbackUsed: z.boolean(),
      error: z.string(),
      processedCount: z.number(),
      transformedRecords: z.array(z.object({
        id: z.string(),
        value: z.string(),
        transformed: z.boolean(),
      })),
    }).optional(),
  }),
  outputSchema: z.object({
    success: z.boolean(),
    processedCount: z.number(),
    hadErrors: z.boolean(),
    recovered: z.boolean(),
    summary: z.string(),
  }),
  execute: async ({ inputData }) => {
    const validResult = inputData['process-valid-data'];
    const errorResult = inputData['handle-data-error'];
    const result = validResult || errorResult;

    if (!result) {
      throw new Error('No branch result found');
    }

    const hadErrors = !!errorResult;
    const recovered = errorResult?.recovered ?? false;
    const processedCount = result.processedCount;

    return {
      success: !hadErrors || recovered,
      processedCount,
      hadErrors,
      recovered,
      summary: !hadErrors
        ? `Successfully processed ${processedCount} records`
        : `Processed ${processedCount} records with recovery: ${errorResult?.error}`,
    };
  },
});

const errorHandlingWorkflow = createWorkflow({
  id: 'error-handling-workflow',
  inputSchema: z.object({
    source: z.enum(['api', 'database', 'file']),
    query: z.string(),
    simulateError: z.boolean().optional(),
  }),
  outputSchema: z.object({
    success: z.boolean(),
    processedCount: z.number(),
    hadErrors: z.boolean(),
    recovered: z.boolean(),
    summary: z.string(),
  }),
  retryConfig: {
    attempts: 3,
    delay: 100,
  },
})
  .then(fetchData)
  .then(validateData)
  .branch([
    [
      async (ctx) => {
        const result = ctx.inputData as unknown as { isValid: boolean };
        return result.isValid === true;
      },
      processValidData,
    ],
    [
      async (ctx) => {
        const result = ctx.inputData as unknown as { isValid: boolean };
        return result.isValid === false;
      },
      handleDataError,
    ],
  ])
  .then(reportResult);

errorHandlingWorkflow.commit();

export { errorHandlingWorkflow };
