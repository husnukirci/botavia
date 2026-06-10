import Anthropic from '@anthropic-ai/sdk';

import { IdentificationResult, type IdentifyRequest } from './schema';

const MAX_CANDIDATES = 3;

function systemPrompt(language: string): string {
  return [
    'You identify houseplants from a single photo and produce a complete, actionable care profile.',
    'Respond with ONLY a single JSON object — no prose, no markdown, no code fences — matching exactly this shape:',
    '{',
    '  "isPlant": boolean,',
    '  "candidates": [{ "commonName": string, "botanicalName": string|null, "confidence": "high"|"medium"|"low" }],',
    '  "careProfile": { "commonName": string|null, "botanicalName": string|null, "family": string|null, "light": string|null, "waterFrequencyDays": integer|null, "waterAmount": string|null, "soil": string|null, "tips": string|null, "background": string|null } | null',
    '}',
    'Return up to three candidates, best first, each with an honest confidence. Provide careProfile for the top candidate only.',
    'If the image is not a plant, or you cannot identify any plant: set isPlant false, candidates [], careProfile null.',
    'Prefer "medium" or "low" confidence over a confident wrong guess. waterFrequencyDays is a positive integer of days between waterings, or null.',
    'Keep care advice conservative and practical. Do not include medical, toxicity, or pet-safety claims.',
    `Write all human-readable text in ${language}.`,
  ].join('\n');
}

/** Strip accidental ```json fences the model may wrap the object in. */
function stripFences(text: string): string {
  return text
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();
}

/**
 * Single Claude vision call (ADR-003): identification candidates + care profile.
 * The model is asked for strict JSON; we Zod-validate it at the boundary
 * (untrusted output). Throws on upstream failure or unparseable/invalid output;
 * the handler maps that to a 502 and the app falls through to manual entry.
 */
export async function identifyPlant(
  apiKey: string,
  model: string,
  request: IdentifyRequest,
  defaultLanguage: string,
): Promise<IdentificationResult> {
  const client = new Anthropic({ apiKey });

  const response = await client.messages.create({
    model,
    max_tokens: 2048,
    system: systemPrompt(request.language ?? defaultLanguage),
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'image',
            source: {
              type: 'base64',
              media_type: request.mediaType,
              data: request.image,
            },
          },
          { type: 'text', text: 'Identify this plant and fill in its care profile.' },
        ],
      },
    ],
  });

  const textBlock = response.content.find((block) => block.type === 'text');
  if (!textBlock || textBlock.type !== 'text') {
    throw new Error('Claude returned no text content');
  }

  let raw: unknown;
  try {
    raw = JSON.parse(stripFences(textBlock.text));
  } catch {
    throw new Error('Claude returned non-JSON output');
  }

  const parsed = IdentificationResult.safeParse(raw);
  if (!parsed.success) {
    throw new Error('Claude output failed schema validation');
  }

  // Enforce "top candidate + up to two alternates" (ADR-005).
  const candidates = parsed.data.candidates.slice(0, MAX_CANDIDATES);
  return {
    isPlant: parsed.data.isPlant,
    candidates,
    careProfile: parsed.data.isPlant ? parsed.data.careProfile : null,
  };
}
