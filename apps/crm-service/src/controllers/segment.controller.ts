import { Request, Response, NextFunction } from 'express';
import { ISegmentService } from '../services/segment.service';

/**
 * Segment Controller
 *
 * Thin wrapper around SegmentService for HTTP handling.
 * All methods delegate to service methods and return JSON responses.
 */
export class SegmentController {
  constructor(private readonly segmentService: ISegmentService) {}

  /**
   * POST /
   * Creates a new segment for the account.
   */
  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { accountId, ...data } = req.body;
      const result = await this.segmentService.createSegment(accountId, data);
      res.status(201).json({ data: result });
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /
   * Lists all segments for the account.
   */
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { accountId } = req.query;
      const result = await this.segmentService.getSegments(accountId as string);
      res.json({ data: result });
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /:id
   * Retrieves a segment by ID.
   */
  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const result = await this.segmentService.getSegmentById(id);
      if (!result) {
        res.status(404).json({ error: 'Segment not found' });
        return;
      }
      res.json({ data: result });
    } catch (error) {
      next(error);
    }
  };

  /**
   * PATCH /:id
   * Updates a segment by ID.
   */
  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const data = req.body;
      const result = await this.segmentService.updateSegment(id, data);
      res.json({ data: result });
    } catch (error) {
      next(error);
    }
  };

  /**
   * DELETE /:id
   * Deletes a segment by ID.
   */
  delete = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      await this.segmentService.deleteSegment(id);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /:id/generate
   * Generates an AI-powered segment from natural language description.
   * @deprecated Use POST /ai-generate instead — this endpoint is kept for back-compat.
   */
  generate = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { accountId, naturalLanguage } = req.body;
      const result = await this.segmentService.generateAISegment(accountId, naturalLanguage);
      res.status(201).json({ data: result });
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /ai-generate
   * Translates a plain-English segment description into structured rules,
   * persists a new Segment, and returns the rules + estimated customer count.
   *
   * Body: { accountId: string, naturalLanguage: string }
   */
  aiGenerate = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { accountId, naturalLanguage } = req.body;
      if (!accountId) {
        res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'accountId is required' } });
        return;
      }
      if (!naturalLanguage || typeof naturalLanguage !== 'string') {
        res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'naturalLanguage must be a non-empty string' } });
        return;
      }
      const result = await this.segmentService.generateAISegment(accountId, naturalLanguage);
      res.status(201).json({ data: result });
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /:id/count
   * Gets the estimated count of customers matching a segment.
   */
  count = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const result = await this.segmentService.getEstimatedCount(id);
      res.json({ data: { count: result } });
    } catch (error) {
      next(error);
    }
  };
}