import { PrismaClient } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { NotFoundError } from '../middlewares/error.middleware';

/**
 * Analytics Service Interface
 */
export interface IAnalyticsService {
  getCampaignMetrics(campaignId: string): Promise<Record<string, unknown>>;
  getCampaignComparison(campaignIds: string[]): Promise<Record<string, unknown>[]>;
  getDashboardKPIs(accountId: string): Promise<Record<string, unknown>>;
  attributeRevenue(campaignId: string, windowDays: number): Promise<number>;
  getSystemHealth(): Promise<Record<string, unknown>>;
  reconcileCampaignStats(campaignId: string): Promise<void>;
}

export class AnalyticsService implements IAnalyticsService {
  private calculateRates(stats: any) {
    const delivered = stats.deliveredCount || 0;
    const sent = stats.sentCount || 0;
    
    return {
      ...stats,
      deliveryRate: sent > 0 ? delivered / sent : 0,
      openRate: delivered > 0 ? stats.openCount / delivered : 0,
      clickRate: delivered > 0 ? stats.clickCount / delivered : 0,
      bounceRate: sent > 0 ? stats.bounceCount / sent : 0,
      failedRate: sent > 0 ? stats.failedCount / sent : 0,
    };
  }

  async getCampaignMetrics(campaignId: string): Promise<Record<string, unknown>> {
    const stats = await prisma.campaignStats.findUnique({
      where: { campaignId },
      include: {
        campaign: {
          select: { name: true, status: true, scheduledAt: true, completedAt: true }
        }
      }
    });

    if (!stats) throw new NotFoundError('Campaign metrics');

    return this.calculateRates(stats);
  }

  async getCampaignComparison(campaignIds: string[]): Promise<Record<string, unknown>[]> {
    const statsList = await prisma.campaignStats.findMany({
      where: { campaignId: { in: campaignIds } },
      include: {
        campaign: { select: { name: true, status: true } }
      }
    });

    return statsList.map(stats => this.calculateRates(stats));
  }

  async getDashboardKPIs(accountId: string): Promise<Record<string, unknown>> {
    // Top-level aggregates
    const [customersCount, ordersCount, campaignsCount] = await Promise.all([
      prisma.customer.count({ where: { accountId } }),
      prisma.order.count({ where: { accountId } }),
      prisma.campaign.count({ where: { accountId } }),
    ]);

    // Revenue sum
    const revenueAggr = await prisma.order.aggregate({
      where: { accountId },
      _sum: { total: true },
    });
    const totalRevenue = revenueAggr._sum.total || 0;

    // Aggregate campaign metrics
    const campaignStatsAggr = await prisma.campaignStats.aggregate({
      where: { campaign: { accountId } },
      _sum: {
        sentCount: true,
        deliveredCount: true,
        openCount: true,
        clickCount: true,
        failedCount: true,
        revenueAttributed: true,
      }
    });

    const sumStats = campaignStatsAggr._sum;

    return {
      totals: {
        customers: customersCount,
        orders: ordersCount,
        campaigns: campaignsCount,
        revenue: Number(totalRevenue),
      },
      campaignPerformance: {
        sent: sumStats.sentCount || 0,
        delivered: sumStats.deliveredCount || 0,
        opened: sumStats.openCount || 0,
        clicked: sumStats.clickCount || 0,
        failed: sumStats.failedCount || 0,
        revenueAttributed: Number(sumStats.revenueAttributed || 0),
        avgOpenRate: (sumStats.deliveredCount || 0) > 0 ? (sumStats.openCount || 0) / (sumStats.deliveredCount || 1) : 0,
        avgClickRate: (sumStats.deliveredCount || 0) > 0 ? (sumStats.clickCount || 0) / (sumStats.deliveredCount || 1) : 0,
      }
    };
  }

  async attributeRevenue(campaignId: string, windowDays: number): Promise<number> {
    // TODO: Advanced attribution logic
    void campaignId;
    void windowDays;
    return 0;
  }

  async getSystemHealth(): Promise<Record<string, unknown>> {
    return { status: 'ok' };
  }

  async reconcileCampaignStats(campaignId: string): Promise<void> {
    // TODO: Nightly reconciliation logic
    void campaignId;
  }
}
