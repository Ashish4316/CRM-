import { Request, Response, NextFunction } from 'express';
import { IAnalyticsService } from '../services/analytics.service';

/**
 * Analytics Controller
 *
 * Thin wrapper around AnalyticsService for HTTP handling.
 * All methods delegate to service methods and return JSON responses.
 */
export class AnalyticsController {
  constructor(private readonly analyticsService: IAnalyticsService) {}

  /**
   * GET /campaigns/:id
   * Retrieves metrics for a specific campaign.
   */
  campaignMetrics = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const result = await this.analyticsService.getCampaignMetrics(id);
      res.json({ data: result });
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /campaigns/compare
   * Compares metrics across multiple campaigns.
   */
  comparison = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { campaignIds } = req.body;
      const result = await this.analyticsService.getCampaignComparison(campaignIds);
      res.json({ data: result });
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /dashboard
   * Retrieves dashboard KPIs for the account.
   */
  dashboard = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { accountId } = req.query;
      const result = await this.analyticsService.getDashboardKPIs(accountId as string);
      res.json({ data: result });
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /health
   * Retrieves system health metrics.
   */
  health = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.analyticsService.getSystemHealth();
      res.json({ data: result });
    } catch (error) {
      next(error);
    }
  };
}