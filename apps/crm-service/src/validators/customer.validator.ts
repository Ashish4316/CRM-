import { z } from 'zod';

export const createCustomerSchema = z.object({
  email: z.string().email().optional(),
  phone: z.string().optional(),
  firstName: z.string().max(100).optional(),
  lastName: z.string().max(100).optional(),
  timezone: z.string().default('UTC'),
});

export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;

export const updateCustomerSchema = z.object({
  email: z.string().email().optional(),
  phone: z.string().optional(),
  firstName: z.string().max(100).optional(),
  lastName: z.string().max(100).optional(),
  timezone: z.string().optional(),
  emailOptOut: z.boolean().optional(),
  smsOptOut: z.boolean().optional(),
});

export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>;

export const listCustomersSchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().min(1).max(100).default(20),
  search: z.string().optional(),
});

export type ListCustomersInput = z.infer<typeof listCustomersSchema>;

export const customerIdParamsSchema = z.object({
  id: z.string().uuid(),
});

export type CustomerIdParamsInput = z.infer<typeof customerIdParamsSchema>;

export const bulkImportCustomersSchema = z.object({
  rows: z.array(z.record(z.string(), z.unknown())).min(1).max(10000),
});

export type BulkImportCustomersInput = z.infer<typeof bulkImportCustomersSchema>;
