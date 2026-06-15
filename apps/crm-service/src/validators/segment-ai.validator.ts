import { z } from 'zod';

// ─────────────────────────────────────────────────────────────────────────────
// Zod Schema — shape Gemini must return
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Operator variants for numeric/date comparisons.
 * ">" / "<" / ">=" / "<=" / "=" are the only primitives Gemini should emit.
 */
const NumericConditionSchema = z.object({
  operator: z.enum(['>', '<', '>=', '<=', '=']),
  value: z.number(),
});

const DateConditionSchema = z.object({
  /** Number of days ago (always positive). Gemini interprets "60 days" as 60 */
  operator: z.enum(['>', '<', '>=', '<=', '=']),
  value: z.number().positive(),
});

/**
 * The canonical AI-generated segment rules object.
 *
 * All fields are optional — the model only emits fields that are relevant to
 * the user's natural language query.
 */
export const AISegmentRulesSchema = z.object({
  city: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .describe('Filter by one or more city names'),

  totalSpend: NumericConditionSchema.optional().describe(
    'Filter by total lifetime spend (USD)'
  ),

  orderCount: NumericConditionSchema.optional().describe(
    'Filter by total number of orders'
  ),

  lastOrderDays: DateConditionSchema.optional().describe(
    'Filter by how many days ago the last order was placed'
  ),
});

export type AISegmentRules = z.infer<typeof AISegmentRulesSchema>;
