import { Router, Request, Response, NextFunction } from 'express';
import { GeminiService } from '../lib/gemini.service';
import { generateMessageSchema } from '../validators/message-generate.validator';
import { ValidationError } from '../middlewares/error.middleware';
import { asyncHandler } from '../middlewares/error.middleware';

const router = Router();

const geminiService = new GeminiService();

/**
 * POST /api/v1/messages/generate
 *
 * Generates AI-powered marketing copy for a given channel.
 *
 * Body:
 *   audience  — Description of the target customer segment
 *   goal      — What the campaign aims to achieve
 *   tone      — professional | friendly | urgent | playful | luxurious
 *   channel   — EMAIL | SMS | WHATSAPP | RCS
 *
 * Returns a channel-shaped message with {{name}} personalisation variables.
 */
router.post(
  '/',
  asyncHandler(async (req: Request, res: Response, _next: NextFunction): Promise<void> => {
    const parsed = generateMessageSchema.safeParse(req.body);

    if (!parsed.success) {
      const details = parsed.error.errors.map((e) => ({
        field: e.path.join('.'),
        issue: e.message,
      }));
      throw new ValidationError('Invalid request body', details);
    }

    const result = await geminiService.generateMessage(parsed.data);

    res.status(200).json({
      data: result,
      meta: {
        channel: parsed.data.channel,
        tone: parsed.data.tone,
        generatedAt: new Date().toISOString(),
      },
    });
  })
);

export default router;
