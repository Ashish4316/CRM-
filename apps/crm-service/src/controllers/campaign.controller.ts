import { Request, Response, NextFunction } from 'express';
import { ICampaignService } from '../services/campaign.service';

/**
 * Campaign Controller
 *
 * Thin wrapper around CampaignService for HTTP handling.
 * All methods delegate to service methods and return JSON responses.
 */
export class CampaignController {
  constructor(private readonly campaignService: ICampaignService) {}

  /**
   * POST /
   * Creates a new campaign for the account.
   * Body: { accountId, name, segmentId, channel, message, scheduledAt? }
   */
  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // S-4: Always use accountId from JWT auth middleware, never trust req.body.accountId
      const result = await this.campaignService.createCampaign({
        ...req.body,
        accountId: req.accountId,
      });
      res.status(201).json({ data: result });
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /
   * Lists campaigns for the account with optional status filter.
   */
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // S-4: Use accountId from JWT, ignore any accountId in query string
      const { status } = req.query;
      const result = await this.campaignService.getCampaigns(
        req.accountId as string,
        status as string | undefined
      );
      res.json({ data: result });
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /:id
   * Retrieves a campaign by ID.
   */
  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const result = await this.campaignService.getCampaignById(id);
      if (!result) {
        res.status(404).json({ error: 'Campaign not found' });
        return;
      }
      res.json({ data: result });
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /:id/launch
   * Launches a campaign.
   */
  launch = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const result = await this.campaignService.launchCampaign(id);
      res.json({ data: result });
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /:id/pause
   * Pauses a running campaign.
   */
  pause = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const result = await this.campaignService.pauseCampaign(id);
      res.json({ data: result });
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /:id/resume
   * Resumes a paused campaign.
   */
  resume = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const result = await this.campaignService.resumeCampaign(id);
      res.json({ data: result });
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /:id/cancel
   * Cancels a campaign.
   */
  cancel = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const result = await this.campaignService.cancelCampaign(id);
      res.json({ data: result });
    } catch (error) {
      next(error);
    }
  };
}