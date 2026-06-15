import { z } from 'zod';

export const segmentDefinitionSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('rule'),
    query: z.record(z.string(), z.unknown()),
  }),
  z.object({
    type: z.literal('ai'),
    query: z.string().min(1),
  }),
]);

export type SegmentDefinitionInput = z.infer<typeof segmentDefinitionSchema>;

export const createSegmentSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(500).optional(),
  definition: segmentDefinitionSchema,
});

export type CreateSegmentInput = z.infer<typeof createSegmentSchema>;

export const updateSegmentSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  description: z.string().max(500).optional(),
  definition: segmentDefinitionSchema.optional(),
});

export type UpdateSegmentInput = z.infer<typeof updateSegmentSchema>;

export const generateAISegmentSchema = z.object({
  naturalLanguage: z.string().min(1).max(500),
});

export type GenerateAISegmentInput = z.infer<typeof generateAISegmentSchema>;
