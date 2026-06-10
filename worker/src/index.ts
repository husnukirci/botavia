/**
 * Botavia identification proxy (ADR-004): a stateless Cloudflare Worker that
 * holds the Claude API key as a secret, forwards a photo to Claude vision, and
 * returns validated structured JSON. It stores no domain data — only ephemeral
 * per-device rate-limit counters in KV (ADR-014).
 *
 * The app never sees the key and never calls Claude directly (invariant #2).
 */
import { identifyPlant } from './identify';
import { IdentifyRequest } from './schema';

interface Env {
  // Secret — set with `wrangler secret put ANTHROPIC_API_KEY`. Never in source.
  ANTHROPIC_API_KEY: string;
  // Vars (wrangler.jsonc).
  CLAUDE_MODEL: string;
  DAILY_LIMIT_PER_DEVICE: string;
  DEFAULT_LANGUAGE: string;
  // Ephemeral rate-limit counters.
  RATE_LIMIT: KVNamespace;
}

function json(body: unknown, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...extraHeaders },
  });
}

/** Seconds remaining until the next UTC midnight (when the daily quota resets). */
function secondsUntilUtcMidnight(now: Date): number {
  const next = new Date(now);
  next.setUTCHours(24, 0, 0, 0);
  return Math.max(1, Math.ceil((next.getTime() - now.getTime()) / 1000));
}

/**
 * Soft per-device daily cap. Best-effort (KV is eventually consistent) — enough
 * to bound abuse and cost, not a hard transactional limit. Returns whether the
 * request is allowed plus retry timing when it isn't.
 */
async function checkRateLimit(
  env: Env,
  deviceId: string,
  now: Date,
): Promise<{ allowed: true } | { allowed: false; retryAfter: number }> {
  const limit = Number(env.DAILY_LIMIT_PER_DEVICE) || 10;
  const day = now.toISOString().slice(0, 10); // YYYY-MM-DD (UTC)
  const key = `rl:${deviceId}:${day}`;

  const current = Number((await env.RATE_LIMIT.get(key)) ?? '0');
  if (current >= limit) {
    return { allowed: false, retryAfter: secondsUntilUtcMidnight(now) };
  }

  await env.RATE_LIMIT.put(key, String(current + 1), {
    expirationTtl: secondsUntilUtcMidnight(now),
  });
  return { allowed: true };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method !== 'POST' || new URL(request.url).pathname !== '/identify') {
      return json({ error: 'not_found' }, 404);
    }

    const deviceId = request.headers.get('x-device-id');
    if (!deviceId) {
      return json({ error: 'missing_device_id' }, 400);
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return json({ error: 'invalid_json' }, 400);
    }

    const parsed = IdentifyRequest.safeParse(body);
    if (!parsed.success) {
      return json({ error: 'invalid_request' }, 400);
    }

    const now = new Date();
    const rate = await checkRateLimit(env, deviceId, now);
    if (!rate.allowed) {
      return json({ error: 'rate_limited' }, 429, {
        'retry-after': String(rate.retryAfter),
      });
    }

    try {
      const result = await identifyPlant(
        env.ANTHROPIC_API_KEY,
        env.CLAUDE_MODEL,
        parsed.data,
        env.DEFAULT_LANGUAGE,
      );
      return json(result);
    } catch {
      // Upstream/model failure — the app falls through to manual entry.
      return json({ error: 'identification_failed' }, 502);
    }
  },
};
