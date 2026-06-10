# Botavia identification proxy

A stateless Cloudflare Worker that powers plant identification. It holds the
Claude API key as a secret, forwards a photo to Claude vision, and returns
validated structured JSON. It is deployed **separately** from the app.

Why it exists: the Claude API key must never ship in the mobile binary
(architecture invariant #2). This Worker is the only thing that calls Claude.
See `docs/decisions.md` ADR-003, ADR-004, and ADR-014.

## Contract

`POST /identify`

- Header `X-Device-Id: <stable per-install id>` (required; used for rate limiting)
- Body: `{ "image": "<base64, no data: prefix>", "mediaType": "image/jpeg" | "image/png" | "image/webp", "language"?: "English" }`
- `200` → `{ isPlant, candidates: [{ commonName, botanicalName, confidence }], careProfile }`
- `400` invalid input / missing device id · `429` rate limited (`Retry-After` header) · `502` upstream/model failure

## Configure & deploy

```sh
cd worker
npm install

# 1. Create the KV namespace for rate-limit counters, then paste the printed id
#    into the "id" field in wrangler.jsonc.
npx wrangler kv namespace create RATE_LIMIT

# 2. Store the Claude API key as a secret (never committed, never in the app).
npx wrangler secret put ANTHROPIC_API_KEY

# 3. (optional) Adjust vars in wrangler.jsonc: CLAUDE_MODEL, DAILY_LIMIT_PER_DEVICE,
#    DEFAULT_LANGUAGE. Default model is claude-opus-4-8; switch to
#    claude-sonnet-4-6 or claude-haiku-4-5 to trade accuracy for cost.

# 4. Deploy.
npm run deploy
```

`wrangler deploy` prints the Worker URL. Point the app at it by setting
`EXPO_PUBLIC_IDENTIFY_URL` (see the app README) to `<worker-url>/identify`.

## Local development

```sh
npm run dev          # wrangler dev — local Worker on http://localhost:8787
# In another shell, store the key for the dev session:
echo "ANTHROPIC_API_KEY=sk-ant-..." > .dev.vars   # gitignored
```

Smoke test (a tiny base64 string won't identify, but proves the path):

```sh
curl -s -X POST http://localhost:8787/identify \
  -H 'content-type: application/json' -H 'x-device-id: dev-1' \
  -d '{"image":"<base64>","mediaType":"image/jpeg"}' | jq
```

## Cost & safety

- **No monthly billing** (invariant #6): Workers + KV free tiers cover expected
  volume. The only variable cost is Claude usage, bounded by the per-device
  daily cap and your Anthropic spend limit.
- Stores no domain data. KV holds only per-device daily counters that expire at
  UTC midnight (ADR-014).
