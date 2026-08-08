import { createStep, createWorkflow } from '@mastra/core/workflows';
import { z } from 'zod';

const delay = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

const orderLineItemSchema = z.object({
  productId: z.string(),
  name: z.string(),
  quantity: z.number().int().positive(),
  unitPrice: z.number().positive(),
});

const orderInputSchema = z.object({
  customerId: z.string(),
  customerTier: z.enum(['standard', 'premium', 'vip']),
  items: z.array(orderLineItemSchema),
  shippingAddress: z.string().min(1),
});

const validateOrder = createStep({
  id: 'validate-order',
  description: 'Validates order input and calculates totals',
  inputSchema: orderInputSchema,
  outputSchema: z.object({
    customerId: z.string(),
    customerTier: z.enum(['standard', 'premium', 'vip']),
    items: z.array(z.object({
      productId: z.string(),
      name: z.string(),
      quantity: z.number(),
      unitPrice: z.number(),
      lineTotal: z.number(),
    })),
    subtotal: z.number(),
    itemCount: z.number(),
    shippingAddress: z.string(),
  }),
  execute: async ({ inputData }) => {
    if (!inputData) {
      throw new Error('Input data not found');
    }

    const items = inputData.items.map(item => ({
      ...item,
      lineTotal: item.quantity * item.unitPrice,
    }));

    const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
    const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

    return {
      customerId: inputData.customerId,
      customerTier: inputData.customerTier,
      items,
      subtotal: Math.round(subtotal * 100) / 100,
      itemCount,
      shippingAddress: inputData.shippingAddress,
    };
  },
});

const processSmallOrder = createStep({
  id: 'process-small-order',
  description: 'Auto-approves small orders under $100',
  inputSchema: z.object({
    customerId: z.string(),
    customerTier: z.enum(['standard', 'premium', 'vip']),
    items: z.array(z.object({
      productId: z.string(),
      name: z.string(),
      quantity: z.number(),
      unitPrice: z.number(),
      lineTotal: z.number(),
    })),
    subtotal: z.number(),
    itemCount: z.number(),
    shippingAddress: z.string(),
  }),
  outputSchema: z.object({
    approvalStatus: z.string(),
    customerId: z.string(),
    subtotal: z.number(),
    priority: z.string(),
  }),
  execute: async ({ inputData }) => {
    const priority = inputData.customerTier === 'vip' ? 'high' : 'normal';

    return {
      approvalStatus: 'auto-approved',
      customerId: inputData.customerId,
      subtotal: inputData.subtotal,
      priority,
    };
  },
});

const processLargeOrder = createStep({
  id: 'process-large-order',
  description: 'Flags large orders for manual review',
  inputSchema: z.object({
    customerId: z.string(),
    customerTier: z.enum(['standard', 'premium', 'vip']),
    items: z.array(z.object({
      productId: z.string(),
      name: z.string(),
      quantity: z.number(),
      unitPrice: z.number(),
      lineTotal: z.number(),
    })),
    subtotal: z.number(),
    itemCount: z.number(),
    shippingAddress: z.string(),
  }),
  outputSchema: z.object({
    approvalStatus: z.string(),
    customerId: z.string(),
    subtotal: z.number(),
    requiresManagerApproval: z.boolean(),
    priority: z.string(),
  }),
  execute: async ({ inputData }) => {
    const requiresManagerApproval = inputData.subtotal >= 500;
    const priority = inputData.customerTier === 'vip' ? 'high' : 'normal';

    return {
      approvalStatus: 'pending-review',
      customerId: inputData.customerId,
      subtotal: inputData.subtotal,
      requiresManagerApproval,
      priority,
    };
  },
});

const finalizeOrder = createStep({
  id: 'finalize-order',
  description: 'Finalizes the order with approval result',
  inputSchema: z.object({
    'process-small-order': z.object({
      approvalStatus: z.string(),
      customerId: z.string(),
      subtotal: z.number(),
      priority: z.string(),
    }).optional(),
    'process-large-order': z.object({
      approvalStatus: z.string(),
      customerId: z.string(),
      subtotal: z.number(),
      requiresManagerApproval: z.boolean(),
      priority: z.string(),
    }).optional(),
  }),
  outputSchema: z.object({
    orderId: z.string(),
    customerId: z.string(),
    subtotal: z.number(),
    status: z.string(),
    priority: z.string(),
  }),
  execute: async ({ inputData }) => {
    const smallResult = inputData['process-small-order'];
    const largeResult = inputData['process-large-order'];
    const branchResult = smallResult || largeResult;

    if (!branchResult) {
      throw new Error('No branch result found');
    }

    const orderId = `ORD-${Date.now()}-${branchResult.customerId.substring(0, 4)}`;
    const status = branchResult.approvalStatus === 'auto-approved' ? 'confirmed' : 'pending_approval';

    return {
      orderId,
      customerId: branchResult.customerId,
      subtotal: branchResult.subtotal,
      status,
      priority: branchResult.priority,
    };
  },
});

const orderWorkflow = createWorkflow({
  id: 'order-workflow',
  inputSchema: orderInputSchema,
  outputSchema: z.object({
    orderId: z.string(),
    customerId: z.string(),
    subtotal: z.number(),
    status: z.string(),
    priority: z.string(),
  }),
})
  .then(validateOrder)
  .branch([
    [
      async (ctx) => {
        const order = ctx.inputData as unknown as { subtotal: number };
        return order.subtotal < 100;
      },
      processSmallOrder,
    ],
    [
      async (ctx) => {
        const order = ctx.inputData as unknown as { subtotal: number };
        return order.subtotal >= 100;
      },
      processLargeOrder,
    ],
  ])
  .then(finalizeOrder);

orderWorkflow.commit();

export { orderWorkflow };
