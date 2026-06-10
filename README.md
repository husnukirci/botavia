# Botavia — the way of plants.

Snap a photo of a houseplant; Botavia identifies it and fills in a complete care
profile, then reminds you when to water. Local-first, privacy-respecting, no
account required.

Botavia is an offline-first mobile app (iOS first, Android-ready) for people who
own houseplants and forget to water them. Photograph a plant → one AI vision
call identifies the species and returns a structured care profile → you confirm
or edit → Botavia derives a watering schedule and fires local reminders. Manual
entry is a first-class path, not a fallback. Everything lives on the device in
SQLite; the only network call is the identification request, routed through a
thin stateless proxy so the API key never ships in the binary.

## Status

Phase 0 — scaffold and guardrails. The app boots to a placeholder home screen;
product features arrive in later phases. See `PLAN.md` for the roadmap.

## Stack

- Expo (SDK 56) + React Native, New Architecture enabled
- TypeScript `strict` + `noUncheckedIndexedAccess`
- Expo Router (file-based, typed routes)
- Jest + React Native Testing Library
- ESLint + Prettier (Expo config)

> The plan locks Expo SDK 53; the current stable tooling scaffolds SDK 56, so we
> build on 56. See the Phase 0 entry in `HANDOFF.md` for the full rationale.

## Getting started

```sh
npm install      # uses .npmrc (legacy-peer-deps) for the SDK 56 + React 19 tree
npm start        # start the Expo dev server, then open in Expo Go
```

Platform shortcuts: `npm run ios`, `npm run android`, `npm run web`.

## Checks

```sh
npm run typecheck   # tsc --noEmit
npm run lint        # eslint
npm run format      # prettier --check
npm test            # jest
```

All four run in CI on every pull request and on push to `main`.

## Project layout

```
app/            Expo Router routes (screens)
src/            everything else: theme/, and later db/, scheduling/, …
src/theme/      design tokens — the source of every color, space, and type style
__tests__/      tests for route components (kept out of app/ so they aren't routes)
worker/         the stateless AI proxy (added in Phase 2, deployed separately)
```

## Governing documents

These are read at the start of every working session and are binding:

- `PLAN.md` — what we build, in what order, and the architecture invariants
- `CLAUDE.md` — how we work in this repo (conventions, testing, definition of done)
- `docs/decisions.md` — the ADRs behind every major choice
- `HANDOFF.md` — where the last session left off and the first action for the next

## License

MIT — see `LICENSE`.
