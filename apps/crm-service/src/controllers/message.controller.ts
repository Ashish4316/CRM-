import { Request, Response, NextFunction } from 'express';
import { ICommunicationService } from '../services/communication.service';

/**
 * Message Controller
 *
 * Thin wrapper around CommunicationService for HTTP handling.
 * All methods delegate to service methods and return JSON responses.
 */
export class MessageController {
  constructor(private readonly communicationService: ICommunicationService) {}

  /**
   * POST /campaigns/:id/messages/generate
   * Generates AI-powered message copy for a campaign.
   */
  generate = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const { variant } = req.body;
      const result = await this.communicationService.generateCopy(id, variant);
      res.status(201).json({ data: result });
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /test
   * Sends a test message to a customer.
   */
  test = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { customerId, ...data } = req.body;
      const result = await this.communicationService.sendTest(customerId, data);
      res.status(201).json({ data: result });
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /
   * Lists communications with optional campaign filter.
   */
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { campaignId } = req.query;
      const result = await this.communicationService.getCommunications(campaignId as string);
      res.json({ data: result });
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /:id
   * Retrieves a communication by ID.
   */
  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const result = await this.communicationService.getCommunicationById(id);
      if (!result) {
        res.status(404).json({ error: 'Communication not found' });
        return;
      }
      res.json({ data: result });
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /:id/events
   * Retrieves the event timeline for a communication.
   */
  events = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const result = await this.communicationService.getEventTimeline(id);
      res.json({ data: result });
    } catch (error) {
      next(error);
    }
  };
}