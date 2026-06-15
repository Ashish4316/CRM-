import { GoogleGenerativeAI } from '@google/generative-ai';
import { prisma } from './prisma';
import { SegmentEngine } from './segment-engine';
import { AppError, ValidationError } from '../middlewares/error.middleware';
import { GeminiParseError, GeminiTimeoutError, GeminiUnavailableError } from './gemini.service';
import {
  buildCopilotSystemPrompt,
  buildCopilotUserPrompt,
  buildPreviewSystemPrompt,
  buildPreviewUserPrompt,
} from './copilot-prompts';
import {
  CopilotIntent,
  CopilotIntentSchema,
  CopilotResponse,
  PREVIEW_SCHEMAS,
} from '../validators/copilot.validator';

const MODEL_NAME = 'gemini-1.5-flash';
const TIMEOUT_MS = 20_000;

// ─────────────────────────────────────────────────────────────────────────────
// Channel recommendation reasoning
// ─────────────────────────────────────────────────────────────────────────────

const CHANNEL_REASONS: Record<string, string> = {
  EMAIL:     'Best for detailed content, re-engagement, and large audiences. High deliverability and rich formatting.',
  SMS:       'Highest open rate (98%). Ideal for urgent, time-sensitive offers with immediate action needed.',
  WHATSAPP:  'Conversational and personal. Best for high-value customer follow-ups with strong engagement rates.',
  RCS:       'Rich media cards with buttons. Best for showcasing products and driving in-app actions.',
};

// ─────────────────────────────────────────────────────────────────────────────
// Campaign name generator
// ─────────────────────────────────────────────────────────────────────────────

function suggestCampaignName(intent: CopilotIntent): string {
  const date = new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  const channelLabel = intent.channel.charAt(0) + intent.channel.slice(1).toLowerCase();
  // Derive a short name from the goal
  const goalWords = intent.goal.split(' ').slice(0, 4).join(' ');
  return `${goalWords} — ${channelLabel} ${date}`;
}

// ─────────────────────────────────────────────────────────────────────────────
// Copilot Service
// ─────────────────────────────────────────────────────────────────────────────

export class CopilotService {
  private readonly genAI: GoogleGenerativeAI;

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new AppError('CONFIGURATION_ERROR', 'GEMINI_API_KEY is not set', 500);
    }
    this.genAI = new GoogleGenerativeAI(apiKey);
  }

  /**
   * Full Copilot pipeline:
   *  1. Parse intent from natural language (Gemini stage 1)
   *  2. Build Prisma where clause from rules
   *  3. Count matching customers + breakdown (email vs phone)
   *  4. Generate channel-specific message preview (Gemini stage 2)
   *  5. Assemble and return CopilotResponse
   */
  async run(request: string, accountId: string): Promise<CopilotResponse> {
    // ── Stage 1: Intent parsing ─────────────────────────────────────────────
    const intent = await this._parseIntent(request);

    // ── Stage 2: Audience evaluation ────────────────────────────────────────
    const whereClause = SegmentEngine.buildWhereClause(accountId, intent.audienceRules);

    const [estimatedCount, withEmail, withPhone] = await Promise.all([
      prisma.customer.count({ where: whereClause }),
      prisma.customer.count({
        where: { ...whereClause, email: { not: null }, emailOptOut: false },
      }),
      prisma.customer.count({
        where: { ...whereClause, phone: { not: null }, smsOptOut: false },
      }),
    ]);

    // ── Stage 3: Message preview generation ─────────────────────────────────
    const preview = await this._generatePreview({
      goal: intent.goal,
      tone: intent.tone,
      audienceSummary: intent.audienceSummary,
      channel: intent.channel,
      estimatedCount,
    });

    // ── Stage 4: Assemble response ───────────────────────────────────────────
    return {
      intent: {
        originalRequest: request,
        audienceSummary: intent.audienceSummary,
        goal: intent.goal,
        tone: intent.tone,
        channel: intent.channel,
      },
      audience: {
        rules: intent.audienceRules,
        estimatedCount,
        breakdown: { withEmail, withPhone },
      },
      channelRecommendation: {
        recommended: intent.channel,
        reason: CHANNEL_REASONS[intent.channel] ?? 'Best fit for this campaign type.',
      },
      preview: { ...preview, channel: intent.channel },
      suggestedCampaignName: suggestCampaignName(intent),
    };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Stage 1: Parse intent
  // ─────────────────────────────────────────────────────────────────────────

  private async _parseIntent(request: string): Promise<CopilotIntent> {
    const rawText = await this._callGemini(
      buildCopilotSystemPrompt(),
      buildCopilotUserPrompt(request),
      0.1,   // Low temperature — deterministic structured output
      512,
    );

    const cleaned = this._stripFences(rawText);

    let parsed: unknown;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      throw new GeminiParseError(rawText, 'Stage 1 response was not valid JSON');
    }

    const result = CopilotIntentSchema.safeParse(parsed);
    if (!result.success) {
      const errors = result.error.errors
        .map((e) => `${e.path.join('.')}: ${e.message}`)
        .join('; ');
      throw new GeminiParseError(rawText, `Intent parse failed: ${errors}`);
    }

    return result.data;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Stage 3: Generate preview
  // ─────────────────────────────────────────────────────────────────────────

  private async _generatePreview(params: {
    goal: string;
    tone: string;
    audienceSummary: string;
    channel: string;
    estimatedCount: number;
  }): Promise<Record<string, unknown>> {
    const rawText = await this._callGemini(
      buildPreviewSystemPrompt(params.channel),
      buildPreviewUserPrompt(params),
      0.75,  // Higher temperature for creative copy
      1024,
    );

    const cleaned = this._stripFences(rawText);

    let parsed: unknown;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      throw new GeminiParseError(rawText, 'Stage 2 preview response was not valid JSON');
    }

    const schema = PREVIEW_SCHEMAS[params.channel];
    if (!schema) throw new AppError('INVALID_CHANNEL', `Unsupported channel: ${params.channel}`, 400);

    const result = schema.safeParse(parsed);
    if (!result.success) {
      const errors = result.error.errors
        .map((e: any) => `${e.path.join('.')}: ${e.message}`)
        .join('; ');
      throw new GeminiParseError(rawText, `Preview parse failed: ${errors}`);
    }

    return result.data as Record<string, unknown>;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Shared Gemini caller
  // ─────────────────────────────────────────────────────────────────────────

  private async _callGemini(
    systemInstruction: string,
    userPrompt: string,
    temperature: number,
    maxOutputTokens: number,
  ): Promise<string> {
    const model = this.genAI.getGenerativeModel({
      model: MODEL_NAME,
      systemInstruction,
      generationConfig: {
        temperature,
        maxOutputTokens,
        responseMimeType: 'application/json',
      },
    });

    try {
      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new GeminiTimeoutError()), TIMEOUT_MS)
      );
      const callPromise = model
        .generateContent(userPrompt)
        .then((r) => r.response.text());

      return await Promise.race([callPromise, timeoutPromise]);
    } catch (err) {
      if (err instanceof GeminiTimeoutError) throw err;
      if (err instanceof AppError) throw err;
      throw new GeminiUnavailableError((err as Error).message);
    }
  }

  private _stripFences(raw: string): string {
    return raw
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
  }
}
