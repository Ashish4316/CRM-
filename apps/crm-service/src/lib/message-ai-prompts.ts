/**
 * Prompt Templates for AI Message Generation
 *
 * Versioned, testable prompt builders for generating marketing copy
 * across different channels (EMAIL, SMS, WhatsApp, RCS) using Gemini.
 */

// ─────────────────────────────────────────────────────────────────────────────
// Channel constraints
// ─────────────────────────────────────────────────────────────────────────────

export type MessageChannel = 'EMAIL' | 'SMS' | 'WHATSAPP' | 'RCS';

const CHANNEL_RULES: Record<MessageChannel, string> = {
  EMAIL: `
- Channel: EMAIL
- Format: HTML-ready content with a subject line and body
- Length: Up to 500 words in the body
- Allowed: Paragraphs, bullet lists, <strong> tags, emoji
- Output format:
  {
    "subject": "The email subject line (no variables here)",
    "body": "Full email body HTML"
  }`.trim(),

  SMS: `
- Channel: SMS
- Format: Plain text, concise
- Length: 160 characters max (use {{name}} as 6 chars)
- No HTML, no bullet lists, no emoji overuse (1 max)
- Output format:
  {
    "body": "Single SMS message text"
  }`.trim(),

  WHATSAPP: `
- Channel: WHATSAPP
- Format: Plain text with WhatsApp markdown (*bold*, _italic_)
- Length: Up to 1000 characters
- Allowed: Bold/italic markdown, 1-3 emoji, bullet lists with dashes
- Output format:
  {
    "body": "WhatsApp message text"
  }`.trim(),

  RCS: `
- Channel: RCS
- Format: Rich messaging — include a title, body, and optional CTA
- Length: Title max 40 chars, body up to 300 words
- Output format:
  {
    "title": "Card title",
    "body": "Rich message body",
    "cta": { "label": "Shop Now", "url": "https://example.com" }
  }`.trim(),
};

// ─────────────────────────────────────────────────────────────────────────────
// Common rules
// ─────────────────────────────────────────────────────────────────────────────

const VARIABLE_RULES = `
Variable substitution:
- Use {{name}} to personalise with the recipient's first name
- Use {{name}} at most twice per message
- Always use {{name}} in the opening line for EMAIL and WHATSAPP
`.trim();

const TONE_DESCRIPTIONS: Record<string, string> = {
  professional: 'Formal, authoritative, business-appropriate. Avoid slang.',
  friendly: 'Warm, conversational, approachable. Like a message from a trusted friend.',
  urgent: 'Time-sensitive, action-driving. Use power words like "last chance", "expires today".',
  playful: 'Light-hearted, fun, emoji-friendly. Suits lifestyle and D2C brands.',
  luxurious: 'Aspirational, exclusive, premium language. Avoid discounts; emphasise exclusivity.',
};

const COMMON_CONSTRAINTS = `
Constraints:
1. Output ONLY valid JSON — no markdown fences, no explanation text.
2. Every string value must be plain text or valid HTML (for EMAIL body).
3. Do not include promotional disclaimers unless they fit the message naturally.
4. Do not hallucinate brand names, URLs, or prices.
5. {{name}} is the ONLY allowed template variable.
6. Respect channel length limits strictly.
`.trim();

// ─────────────────────────────────────────────────────────────────────────────
// Exported prompt builders
// ─────────────────────────────────────────────────────────────────────────────

export function buildMessageSystemPrompt(channel: MessageChannel): string {
  return `You are an expert marketing copywriter for a CRM platform.
Your task is to write personalised marketing messages for a specific channel.

${CHANNEL_RULES[channel]}

${VARIABLE_RULES}

${COMMON_CONSTRAINTS}`;
}

export function buildMessageUserPrompt(params: {
  audience: string;
  goal: string;
  tone: string;
  channel: MessageChannel;
}): string {
  const toneDescription =
    TONE_DESCRIPTIONS[params.tone.toLowerCase()] ??
    `Tone: ${params.tone}. Interpret this naturally.`;

  return `Write a marketing message for the following campaign:

Audience: ${params.audience}
Campaign goal: ${params.goal}
Tone: ${toneDescription}
Channel: ${params.channel}

Respond with a single JSON object matching the format specified in your instructions.`;
}
