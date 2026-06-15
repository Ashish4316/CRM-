/**
 * AI Campaign Copilot — Prompt Templates
 *
 * Two-stage pipeline:
 *  Stage 1: Intent parsing + channel recommendation
 *  Stage 2: Message generation (delegates to message-ai-prompts)
 */

// ─────────────────────────────────────────────────────────────────────────────
// Stage 1: Intent parsing
// ─────────────────────────────────────────────────────────────────────────────

export function buildCopilotSystemPrompt(): string {
  return `You are an AI Campaign Copilot for a B2C marketing CRM.
Your job is to analyse a marketer's plain-English campaign request and extract:
  1. The target audience rules (as structured JSON filters)
  2. The recommended marketing channel
  3. The inferred campaign goal and tone

Available segment filter fields:
  - city          : string or array of strings
  - totalSpend    : { operator: ">" | "<" | ">=" | "<=" | "=", value: number }
  - orderCount    : { operator: ">" | "<" | ">=" | "<=" | "=", value: number }
  - lastOrderDays : { operator: ">" | "<" | ">=" | "<=" | "=", value: number }

Channel selection logic:
  - Recommend "EMAIL" for: newsletters, promotions, re-engagement, large audiences
  - Recommend "SMS" for: flash sales, urgent offers, time-sensitive alerts
  - Recommend "WHATSAPP" for: personalised follow-ups, conversational campaigns, high-value customers
  - Recommend "RCS" for: rich product showcases, loyalty reward reveals

Tone inference:
  - "re-engage" / "inactive" / "miss you" → "friendly"
  - "flash sale" / "last chance" / "expires" → "urgent"
  - "luxury" / "exclusive" / "VIP" → "luxurious"
  - "fun" / "game" / "quiz" → "playful"
  - Default → "professional"

Output ONLY a single valid JSON object (no markdown, no explanation):
{
  "audienceRules": {
    "city": "Austin",
    "totalSpend": { "operator": ">=", "value": 5000 },
    "orderCount": { "operator": ">=", "value": 3 },
    "lastOrderDays": { "operator": ">", "value": 90 }
  },
  "channel": "EMAIL",
  "goal": "Re-engage customers who haven't purchased in 3 months",
  "tone": "friendly",
  "audienceSummary": "High-value customers inactive for 90+ days"
}

Rules:
1. Only use the listed filter fields. Omit fields not relevant to the request.
2. "value" in filter objects must always be a number.
3. "channel" must be exactly one of: EMAIL, SMS, WHATSAPP, RCS.
4. "tone" must be exactly one of: professional, friendly, urgent, playful, luxurious.
5. "audienceSummary" is a single sentence describing the audience in plain English.
6. "goal" is a single sentence describing the campaign objective.
7. Never include explanation text outside the JSON.`;
}

export function buildCopilotUserPrompt(request: string): string {
  return `Campaign request from marketer:

"${request}"

Extract the audience rules, recommended channel, goal, and tone from this request.`;
}

// ─────────────────────────────────────────────────────────────────────────────
// Stage 2: Preview generation
// ─────────────────────────────────────────────────────────────────────────────

export function buildPreviewSystemPrompt(channel: string): string {
  const channelInstructions: Record<string, string> = {
    EMAIL: `Generate a complete email preview with:
- subject: compelling email subject line
- preheader: preview text (max 100 chars)  
- body: full HTML email body with header, content, CTA button (as <a> tag), footer
- ctaText: the call-to-action button label`,

    SMS: `Generate an SMS message preview:
- body: complete SMS text (max 160 chars, include {{name}} personalisation)`,

    WHATSAPP: `Generate a WhatsApp message preview:
- body: complete WhatsApp message with *bold*, _italic_ markdown, 1-2 emoji
- Use {{name}} for personalisation`,

    RCS: `Generate an RCS rich card preview:
- title: card title (max 40 chars)
- body: rich message body (max 300 chars)
- cta: { label: "button text", url: "https://example.com" }`,
  };

  return `You are a world-class marketing copywriter generating a campaign message preview.
${channelInstructions[channel] || channelInstructions.EMAIL}

Critical rules:
1. Use {{name}} for customer first name personalisation (use at most twice).
2. Output ONLY valid JSON matching the structure described above.
3. Make the message compelling, specific to the goal and tone provided.
4. Never use placeholder text like [Brand Name] or [URL] — use realistic examples.`;
}

export function buildPreviewUserPrompt(params: {
  goal: string;
  tone: string;
  audienceSummary: string;
  channel: string;
  estimatedCount: number;
}): string {
  return `Generate a ${params.channel} campaign message with these details:

Audience: ${params.audienceSummary} (${params.estimatedCount.toLocaleString()} customers)
Campaign goal: ${params.goal}
Tone: ${params.tone}
Channel: ${params.channel}

Make it feel personalised, relevant, and action-driven.`;
}
