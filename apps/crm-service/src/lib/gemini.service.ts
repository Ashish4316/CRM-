import { GoogleGenerativeAI } from '@google/generative-ai';
import { AISegmentRulesSchema, AISegmentRules } from '../validators/segment-ai.validator';
import { buildSystemPrompt, buildUserPrompt } from './segment-ai-prompts';
import { buildMessageSystemPrompt, buildMessageUserPrompt, MessageChannel } from './message-ai-prompts';
import { GenerateMessageInput, MESSAGE_OUTPUT_SCHEMAS, GeneratedMessage } from '../validators/message-generate.validator';
import { AppError, ValidationError } from '../middlewares/error.middleware';

const MODEL_NAME = 'gemini-1.5-flash';
const MAX_RETRIES = 2;
const TIMEOUT_MS = 15_000;

// ─────────────────────────────────────────────────────────────────────────────
// Custom error types
// ─────────────────────────────────────────────────────────────────────────────

export class GeminiParseError extends AppError {
  constructor(
    public readonly rawResponse: string,
    public readonly zodErrors: string
  ) {
    super(
      'AI_PARSE_ERROR',
      `Gemini returned a response that does not match the expected schema: ${zodErrors}`,
      422
    );
    this.name = 'GeminiParseError';
  }
}

export class GeminiTimeoutError extends AppError {
  constructor() {
    super('AI_TIMEOUT', 'The AI service took too long to respond. Please try again.', 504);
    this.name = 'GeminiTimeoutError';
  }
}

export class GeminiUnavailableError extends AppError {
  constructor(cause: string) {
    super('AI_UNAVAILABLE', `AI service is temporarily unavailable: ${cause}`, 503);
    this.name = 'GeminiUnavailableError';
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Gemini Service
// ─────────────────────────────────────────────────────────────────────────────

/**
 * GeminiService
 *
 * Wraps the Google Generative AI SDK. Responsible for:
 * 1. Calling Gemini with versioned prompt templates
 * 2. Stripping markdown fences from the raw text response
 * 3. Parsing & validating the JSON via Zod
 * 4. Retrying on transient failures (network errors, empty responses)
 * 5. Surfacing typed errors that the service layer can catch and handle
 */
export class GeminiService {
  private readonly genAI: GoogleGenerativeAI;

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new AppError(
        'CONFIGURATION_ERROR',
        'GEMINI_API_KEY environment variable is not set',
        500
      );
    }
    this.genAI = new GoogleGenerativeAI(apiKey);
  }

  /**
   * Translates a natural language customer segment description into structured
   * `AISegmentRules` using Gemini.
   *
   * @param naturalLanguage - Free-text marketer input
   * @returns Validated and typed segment rules object
   * @throws GeminiParseError  — Gemini responded but schema validation failed
   * @throws GeminiTimeoutError — Gemini did not respond within TIMEOUT_MS
   * @throws GeminiUnavailableError — Network / API error
   */
  async translateToSegmentRules(naturalLanguage: string): Promise<AISegmentRules> {
    const trimmed = naturalLanguage.trim();
    if (!trimmed) {
      throw new ValidationError('Natural language input cannot be empty');
    }
    if (trimmed.length > 2000) {
      throw new ValidationError('Natural language input must be 2000 characters or fewer');
    }

    return this._callWithRetry(trimmed, MAX_RETRIES);
  }

  /**
   * Generates a personalised marketing message for the given channel.
   *
   * @param input - Validated GenerateMessageInput (audience, goal, tone, channel)
   * @returns Channel-typed generated message object with {{name}} variables
   * @throws GeminiParseError      — response didn't match expected output schema
   * @throws GeminiTimeoutError    — Gemini didn't respond in time
   * @throws GeminiUnavailableError — Network / API error
   */
  async generateMessage(input: GenerateMessageInput): Promise<GeneratedMessage> {
    return this._callGenerateMessage(input, MAX_RETRIES);
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Private helpers — Segment
  // ───────────────────────────────────────────────────────────────────────────

  private async _callWithRetry(input: string, retriesLeft: number): Promise<AISegmentRules> {
    try {
      return await this._callGemini(input);
    } catch (err) {
      // Retry on transient errors but not on validation/parse errors
      if (
        retriesLeft > 0 &&
        !(err instanceof GeminiParseError) &&
        !(err instanceof ValidationError)
      ) {
        return this._callWithRetry(input, retriesLeft - 1);
      }
      throw err;
    }
  }

  private async _callGemini(input: string): Promise<AISegmentRules> {
    const model = this.genAI.getGenerativeModel({
      model: MODEL_NAME,
      systemInstruction: buildSystemPrompt(),
      generationConfig: {
        temperature: 0.1,       // Low temp for deterministic JSON output
        maxOutputTokens: 512,
        responseMimeType: 'application/json',
      },
    });

    let rawText: string;

    try {
      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new GeminiTimeoutError()), TIMEOUT_MS)
      );

      const callPromise = model
        .generateContent(buildUserPrompt(input))
        .then((r) => r.response.text());

      rawText = await Promise.race([callPromise, timeoutPromise]);
    } catch (err) {
      if (err instanceof GeminiTimeoutError) throw err;
      if (err instanceof AppError) throw err;
      throw new GeminiUnavailableError((err as Error).message);
    }

    return this._parseAndValidate(rawText);
  }

  /**
   * Strips ```json ... ``` fences (if any) and parses the JSON.
   * Then runs the result through Zod.
   */
  private _parseAndValidate(rawText: string): AISegmentRules {
    // Strip markdown code fences that models sometimes emit despite instructions
    const cleaned = rawText
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    let parsed: unknown;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      throw new GeminiParseError(rawText, 'Response was not valid JSON');
    }

    const result = AISegmentRulesSchema.safeParse(parsed);
    if (!result.success) {
      const zodErrors = result.error.errors
        .map((e) => `${e.path.join('.')}: ${e.message}`)
        .join('; ');
      throw new GeminiParseError(rawText, zodErrors);
    }

    return result.data;
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Private helpers — Message generation
  // ───────────────────────────────────────────────────────────────────────────

  private async _callGenerateMessage(
    input: GenerateMessageInput,
    retriesLeft: number
  ): Promise<GeneratedMessage> {
    try {
      return await this._callGeminiForMessage(input);
    } catch (err) {
      if (
        retriesLeft > 0 &&
        !(err instanceof GeminiParseError) &&
        !(err instanceof ValidationError)
      ) {
        return this._callGenerateMessage(input, retriesLeft - 1);
      }
      throw err;
    }
  }

  private async _callGeminiForMessage(
    input: GenerateMessageInput
  ): Promise<GeneratedMessage> {
    const model = this.genAI.getGenerativeModel({
      model: MODEL_NAME,
      systemInstruction: buildMessageSystemPrompt(input.channel as MessageChannel),
      generationConfig: {
        temperature: 0.7,       // Higher temp = more creative marketing copy
        maxOutputTokens: 1024,
        responseMimeType: 'application/json',
      },
    });

    let rawText: string;

    try {
      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new GeminiTimeoutError()), TIMEOUT_MS)
      );

      const callPromise = model
        .generateContent(buildMessageUserPrompt({
          audience: input.audience,
          goal: input.goal,
          tone: input.tone,
          channel: input.channel as MessageChannel,
        }))
        .then((r) => r.response.text());

      rawText = await Promise.race([callPromise, timeoutPromise]);
    } catch (err) {
      if (err instanceof GeminiTimeoutError) throw err;
      if (err instanceof AppError) throw err;
      throw new GeminiUnavailableError((err as Error).message);
    }

    return this._parseAndValidateMessage(rawText, input.channel);
  }

  private _parseAndValidateMessage(
    rawText: string,
    channel: string
  ): GeneratedMessage {
    const cleaned = rawText
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    let parsed: unknown;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      throw new GeminiParseError(rawText, 'Response was not valid JSON');
    }

    const schema = MESSAGE_OUTPUT_SCHEMAS[channel as keyof typeof MESSAGE_OUTPUT_SCHEMAS];
    const result = schema.safeParse(parsed);

    if (!result.success) {
      const zodErrors = result.error.errors
        .map((e: any) => `${e.path.join('.')}: ${e.message}`)
        .join('; ');
      throw new GeminiParseError(rawText, zodErrors);
    }

    return { ...result.data, channel } as GeneratedMessage;
  }
}
