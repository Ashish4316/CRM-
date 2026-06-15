import { Router, Request, Response, NextFunction } from 'express';
import { CopilotService } from '../lib/copilot.service';
import { copilotRequestSchema } from '../validators/copilot.validator';
import { ValidationError, asyncHandler } from '../middlewares/error.middleware';

const router = Router();
const copilotService = new CopilotService();

/**
 * POST /api/v1/copilot
 *
 * The AI Campaign Copilot flagship endpoint.
 *
 * Body:
 *   request   — Natural language campaign intent (e.g. "Re-engage customers inactive for 90 days")
 *   accountId — The account to scope audience evaluation to
 *
 * Pipeline:
 *   1. Gemini parses intent → audience rules, channel, goal, tone
 *   2. Prisma evaluates audience → estimated count + email/phone breakdown
 *   3. Gemini generates channel-specific message preview
 *   4. Returns structured CopilotResponse
 */
router.post(
  '/',
  asyncHandler(async (req: Request, res: Response, _next: NextFunction): Promise<void> => {
    const parsed = copilotRequestSchema.safeParse(req.body);

    if (!parsed.success) {
      const details = parsed.error.errors.map((e) => ({
        field: e.path.join('.'),
        issue: e.message,
      }));
      throw new ValidationError('Invalid copilot request', details);
    }

    const { request, accountId } = parsed.data;

    const startMs = Date.now();
    const result = await copilotService.run(request, accountId);
    const durationMs = Date.now() - startMs;

    res.status(200).json({
      data: result,
      meta: {
        durationMs,
        generatedAt: new Date().toISOString(),
        model: process.env.AI_MODEL_NAME || 'unknown',
        stages: 2,
      },
    });
  })
);

export default router;
