import { createStep, createWorkflow } from '@mastra/core/workflows';
import { z } from 'zod';

const delay = (ms: number) => new Promise<void>(resolve => setTimeout(() => resolve(), ms));

const entityInputSchema = z.object({
  entityId: z.string(),
  entityType: z.enum(['company', 'person', 'product']),
});

const lookupEntity = createStep({
  id: 'lookup-entity',
  description: 'Looks up base entity information',
  inputSchema: entityInputSchema,
  outputSchema: z.object({
    entityId: z.string(),
    entityType: z.enum(['company', 'person', 'product']),
    name: z.string(),
    baseInfo: z.record(z.string(), z.unknown()),
  }),
  execute: async ({ inputData }) => {
    await delay(50);

    const mockData: Record<string, { name: string; info: Record<string, unknown> }> = {
      'company-1': {
        name: 'Acme Corp',
        info: { founded: 1985, employees: 1200, industry: 'technology' },
      },
      'person-1': {
        name: 'Jane Smith',
        info: { role: 'Engineer', department: 'R&D', seniority: 'senior' },
      },
      'product-1': {
        name: 'Widget Pro',
        info: { category: 'electronics', sku: 'WID-001', inStock: true },
      },
    };

    const entry = mockData[inputData.entityId] || {
      name: `Unknown ${inputData.entityType}`,
      info: { note: 'lookup_fallback' },
    };

    return {
      entityId: inputData.entityId,
      entityType: inputData.entityType,
      name: entry.name,
      baseInfo: entry.info,
    };
  },
});

const fetchSocialStats = createStep({
  id: 'fetch-social-stats',
  description: 'Fetches social media statistics for the entity',
  inputSchema: z.object({
    entityId: z.string(),
    entityType: z.enum(['company', 'person', 'product']),
    name: z.string(),
    baseInfo: z.record(z.string(), z.unknown()),
  }),
  outputSchema: z.object({
    followers: z.number(),
    mentions: z.number(),
    sentiment: z.number(),
  }),
  execute: async ({ inputData }) => {
    await delay(100);

    return {
      followers: Math.floor(Math.random() * 10000),
      mentions: Math.floor(Math.random() * 500),
      sentiment: Number((Math.random() * 2 - 1).toFixed(2)),
    };
  },
});

const fetchFinancialData = createStep({
  id: 'fetch-financial-data',
  description: 'Fetches financial data for the entity',
  inputSchema: z.object({
    entityId: z.string(),
    entityType: z.enum(['company', 'person', 'product']),
    name: z.string(),
    baseInfo: z.record(z.string(), z.unknown()),
  }),
  outputSchema: z.object({
    revenue: z.number().optional(),
    marketCap: z.number().optional(),
    currency: z.string(),
  }),
  execute: async ({ inputData }) => {
    await delay(80);

    if (inputData.entityType !== 'company') {
      return { currency: 'USD' };
    }

    return {
      revenue: Math.floor(Math.random() * 1000000000),
      marketCap: Math.floor(Math.random() * 10000000000),
      currency: 'USD',
    };
  },
});

const fetchGeolocation = createStep({
  id: 'fetch-geolocation',
  description: 'Fetches geolocation data for the entity',
  inputSchema: z.object({
    entityId: z.string(),
    entityType: z.enum(['company', 'person', 'product']),
    name: z.string(),
    baseInfo: z.record(z.string(), z.unknown()),
  }),
  outputSchema: z.object({
    country: z.string(),
    city: z.string(),
    coordinates: z.object({
      lat: z.number(),
      lng: z.number(),
    }),
  }),
  execute: async ({ inputData }) => {
    await delay(60);

    const locations: Record<string, { country: string; city: string; lat: number; lng: number }> = {
      'company-1': { country: 'US', city: 'San Francisco', lat: 37.7749, lng: -122.4194 },
      'person-1': { country: 'US', city: 'New York', lat: 40.7128, lng: -74.006 },
      'product-1': { country: 'US', city: 'Chicago', lat: 41.8781, lng: -87.6298 },
    };

    const loc = locations[inputData.entityId] || {
      country: 'Unknown',
      city: 'Unknown',
      lat: 0,
      lng: 0,
    };

    return {
      country: loc.country,
      city: loc.city,
      coordinates: { lat: loc.lat, lng: loc.lng },
    };
  },
});

const mergeEnrichment = createStep({
  id: 'merge-enrichment',
  description: 'Merges all parallel enrichment data into a single result',
  inputSchema: z.object({
    'fetch-social-stats': z.object({
      followers: z.number(),
      mentions: z.number(),
      sentiment: z.number(),
    }),
    'fetch-financial-data': z.object({
      revenue: z.number().optional(),
      marketCap: z.number().optional(),
      currency: z.string(),
    }),
    'fetch-geolocation': z.object({
      country: z.string(),
      city: z.string(),
      coordinates: z.object({
        lat: z.number(),
        lng: z.number(),
      }),
    }),
  }),
  outputSchema: z.object({
    entityId: z.string(),
    name: z.string(),
    type: z.enum(['company', 'person', 'product']),
    enriched: z.object({
      social: z.object({ followers: z.number(), mentions: z.number(), sentiment: z.number() }),
      financial: z.object({ revenue: z.number().optional(), marketCap: z.number().optional(), currency: z.string() }),
      location: z.object({ country: z.string(), city: z.string(), coordinates: z.object({ lat: z.number(), lng: z.number() }) }),
    }),
    enrichmentTimestamp: z.string(),
  }),
  execute: async ({ inputData }) => {
    return {
      entityId: 'merged',
      name: 'Enriched Entity',
      type: 'company' as const,
      enriched: {
        social: inputData['fetch-social-stats'],
        financial: inputData['fetch-financial-data'],
        location: inputData['fetch-geolocation'],
      },
      enrichmentTimestamp: new Date().toISOString(),
    };
  },
});

const enrichmentWorkflow = createWorkflow({
  id: 'enrichment-workflow',
  inputSchema: entityInputSchema,
  outputSchema: z.object({
    entityId: z.string(),
    name: z.string(),
    type: z.enum(['company', 'person', 'product']),
    enriched: z.object({
      social: z.object({ followers: z.number(), mentions: z.number(), sentiment: z.number() }),
      financial: z.object({ revenue: z.number().optional(), marketCap: z.number().optional(), currency: z.string() }),
      location: z.object({ country: z.string(), city: z.string(), coordinates: z.object({ lat: z.number(), lng: z.number() }) }),
    }),
    enrichmentTimestamp: z.string(),
  }),
})
  .then(lookupEntity)
  .parallel([fetchSocialStats, fetchFinancialData, fetchGeolocation])
  .then(mergeEnrichment);

enrichmentWorkflow.commit();

export { enrichmentWorkflow };
