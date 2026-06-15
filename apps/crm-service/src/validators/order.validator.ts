import { z } from 'zod';

export const createOrderSchema = z.object({
  externalId: z.string().min(1).max(100),
  source: z.string().min(1).max(50),
  status: z.enum(['pending', 'paid', 'shipped', 'cancelled', 'refunded']),
  total: z.coerce.number().positive(),
  currency: z.string().length(3).default('USD'),
  lineItems: z.array(z.object({
    productId: z.string(),
    sku: z.string(),
    name: z.string(),
    qty: z.coerce.number().positive().int(),
    unitPrice: z.coerce.number().positive(),
    total: z.coerce.number().positive(),
  })).min(1),
  customerId: z.string().optional(),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;

export const listOrdersSchema = z.object({
  customerId: z.string().optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().min(1).max(100).default(20),
});

export type ListOrdersInput = z.infer<typeof listOrdersSchema>;

export const orderIdParamsSchema = z.object({
  id: z.string().uuid(),
});

export type OrderIdParamsInput = z.infer<typeof orderIdParamsSchema>;

export const revenueQuerySchema = z.object({
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
});

export type RevenueQueryInput = z.infer<typeof revenueQuerySchema>;
