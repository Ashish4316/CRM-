import { z } from 'zod';

export const getCampaignMetricsSchema = z.object({
  campaignId: z.string().uuid(),
});

export type GetCampaignMetricsInput = z.infer<typeof getCampaignMetricsSchema>;

export const getCampaignComparisonSchema = z.object({
  campaignIds: z.array(z.string().uuid()).min(2).max(10),
});

export type GetCampaignComparisonInput = z.infer<typeof getCampaignComparisonSchema>;

export const getDashboardKPISchema = z.object({
  accountId: z.string().uuid(),
});

export type GetDashboardKPIInput = z.infer<typeof getDashboardKPISchema>;

export const attributeRevenueSchema = z.object({
  campaignId: z.string().uuid(),
  windowDays: z.number().positive().default(7),
});

export type AttributeRevenueInput = z.infer<typeof attributeRevenueSchema>;