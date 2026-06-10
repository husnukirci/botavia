# Botavia — Session Handoffs

Newest entry on top. Each entry: what shipped, key files, deviations (with
reason), and the exact first action for the next phase. The next session reads
`PLAN.md` + `CLAUDE.md` + the latest entry here — not the whole history.

---

## Phase 1 — Data foundation & manual plant CRUD (2026-06-10)

**Status:** complete. Tagged `phase-1`.

### What shipped

The app is genuinely useful with zero AI: add a plant by hand with a photo and a
full care profile, browse the collection, view detail, edit, and delete.

- **Drizzle schema + migration** for the five tables in `PLAN.md §7` (`plants`,
  `care_profiles`, `photos`, `watering_events`, `schedules`). Text UUID PKs,
  cascade-delete FKs, epoch-ms timestamps. Applied at runtime via `useMigrations`
  in the root layout (calm setting-up / error gates).
- **Typed query layer** (`src/db/queries/plants.ts`): create-with-care-profile,
  list, detail, update, delete (cascade, returns photo URIs to clean up), and
  photo attach/make-primary. `db` is injected so the critical paths are tested in
  Node against in-memory SQLite (5 tests).
- **Form logic** (`src/plants/form.ts`): pure reducer + validation +
  `toPlantInput` (7 tests). **Reactive hooks** (`use-plants.ts`) over Drizzle
  `useLiveQuery` returning typed error/empty/notFound/ready states.
- **Screens**: collection list (empty state in product voice), detail (care
  profile shows only filled rows; remove-with-confirm), create and edit forms via
  a shared `PlantForm`.
- **Photos**: capture (camera) / pick (library) via expo-image-picker, copied
  into the document directory with the new expo-file-system `File`/`Directory`
  API; the DB holds the URI (invariant #1). Displayed via expo-image with a calm
  initial-bearing placeholder.
- **UI primitives** (`src/components/`): AppText, Screen, Button, TextField,
  StateMessage, PlantThumb — all token-driven (CLAUDE.md §3).

**Gate:** typecheck · lint · format · test all green (16 tests). Verified on the
iOS simulator: migrations run, empty state, list with real data that **survives
app restart** (SQLite persistence), detail, and the create form all render
correctly.

### Key files

- `src/db/`: `schema.ts`, `client.ts`, `ids.ts`, `types.ts`, `queries/plants.ts`,
  `test-support/memory-db.ts`. `drizzle/` holds the generated migration.
- `src/plants/`: `form.ts`, `use-plants.ts`, `plant-form.tsx`, `photo-picker.tsx`,
  `photos.ts`.
- `app/index.tsx` (list), `app/plant/new.tsx`, `app/plant/[id].tsx`,
  `app/plant/[id]/edit.tsx`.

### Deviations / decisions

1. **Text UUID primary keys** (not integer autoincrement) — sync-friendly for the
   ADR-008 backlog and clean for client-created rows. `PLAN.md §7` left the DDL
   to this phase.
2. **List ordering by `rowid`**, not `createdAt` — the SQL timestamp default is
   second-resolution, so rowid gives deterministic newest-first.
3. **expo-file-system new API** (`File`/`Directory`/`Paths`); the legacy API is
   deprecated in SDK 56.
4. **Photos via expo-image-picker** for both camera and library (its
   `launchCameraAsync` covers capture), rather than a custom expo-camera screen —
   fewer moving parts for the same result. expo-camera can be added later if a
   bespoke capture UI is wanted.
5. **better-sqlite3** added as a dev dependency to run the query layer in Node.
6. Removed the Phase 0 placeholder home test (its screen became the plant list).

### Notes for later

- Screen-interaction tests (tap/type) aren't automatable in this environment
  (accessibility access denied), so screen-level UI tests are deferred; Tier-1
  logic (query layer + reducer) is fully covered. The CLAUDE.md §4 Tier-2 target
  is the Phase 2 identification flow.
- The simulator DB currently holds two seeded demo plants (Monstera, Snake plant)
  used for verification — delete them in-app or reinstall to clear.

### Exact first action for Phase 2

Stand up the Cloudflare Worker proxy skeleton: create `/worker` (separate deploy)
with a stateless endpoint that accepts an image and will call Claude vision. The
API key lives only in the Worker secret store — never in the app or repo
(invariant #2). Define the `IdentificationProvider` interface in the app
(`src/identification/`) before wiring `ClaudeWorkerProvider`. Start a fresh
session; read `PLAN.md §6 Phase 2`, `CLAUDE.md`, and this entry.

---

## Phase 0 — Scaffold & guardrails (2026-06-10)

**Status:** complete. Tagged `phase-0`.

### What shipped

A runnable, feature-free Expo app with the full guardrail layer:

- Expo (SDK 56) + React Native 0.85 + React 19, New Architecture enabled.
- Expo Router (file-based, typed routes) with a single placeholder home route
  that reads entirely from design tokens.
- TypeScript `strict` + `noUncheckedIndexedAccess`; `@/*` path alias to `src/`.
- Design tokens (`src/theme/tokens.ts`): the calm/botanical "field journal"
  palette, type scale, spacing, and radii — the single source of every color and
  measure (CLAUDE.md §3).
- ESLint (flat config, `eslint-config-expo`) + Prettier, both wired to npm
  scripts and the CI gate.
- Jest + React Native Testing Library; five passing tests (token invariants +
  a home-screen render).
- GitHub Actions CI: `typecheck` · `lint` · `format` · `test` on every PR and
  on push to `main`.
- `eas.json` with `development` / `preview` / `production` profiles, no secrets.
- Seeded `README.md` (canonical About block + tagline), `.gitignore`, MIT
  `LICENSE`. Governing docs (`PLAN.md`, `CLAUDE.md`, `docs/decisions.md`) present.

**Gate:** `npm run typecheck`, `npm run lint`, `npm run format`, `npm test` all
pass locally and in CI. The app bundles cleanly (`expo export --platform ios`),
confirming it boots to the placeholder in Expo Go.

### Key files

- `app/_layout.tsx`, `app/index.tsx` — root Stack + placeholder home.
- `src/theme/tokens.ts` — design tokens (+ `src/theme/tokens.test.ts`).
- `__tests__/home-screen.test.tsx` — screen test (see deviation #4).
- `tsconfig.json`, `babel.config.js`, `eslint.config.js`, `.prettierrc`,
  `jest.config.js`, `jest.setup.ts`.
- `.github/workflows/ci.yml`, `eas.json`, `app.json`, `package.json`, `.npmrc`.

### Deviations from PLAN.md (with reason)

1. **Expo SDK 56, not 53 (RN 0.85, React 19).** `PLAN.md §3` / ADR-001 lock
   SDK 53, but the current stable tooling (`create-expo-app@latest`, mid-2026)
   scaffolds SDK 56 and no longer produces SDK 53 cleanly. Per the session rule
   "follow reality, choose the current stable equivalent, record the deviation."
   New Architecture is default-on in SDK 56, so invariant intent is preserved.
   This does not touch any architecture invariant. Recorded as **ADR-013**,
   which supersedes the SDK/RN version pin in ADR-001; read `PLAN.md §3`
   versions as "Expo managed, current stable SDK, New Architecture on."
2. **`.npmrc` with `legacy-peer-deps=true`.** The SDK 56 + React 19 dependency
   tree has strict peer ranges that npm 10 cannot satisfy otherwise (a transitive
   `react-dom@19.2.7` wants `react@19.2.7` while Expo pins `react@19.2.3`). This
   is install config, not a runtime dependency. `npm ci` honors it, so CI is
   reproducible.
3. **Jest pinned to 29, ESLint to 9.** `jest-expo@56` targets the Jest 29 line
   (its `@jest/*` deps are `^29`); installing Jest 30 broke the runtime
   (`throwIfBetweenTests` vs Expo's lazy globals). `eslint-config-expo@56`'s
   `eslint-plugin-react` calls APIs removed in ESLint 10, so ESLint is pinned to
   9. Both are the versions the Expo config is actually built against.
4. **Route tests live in `__tests__/`, not beside the route.** Expo Router's
   `require.context` ignore list only covers `+api`/`+html`/`+middleware`, so a
   `*.test.tsx` under `app/` is treated as a route and bundled (pulling node-only
   test deps into the app bundle). Pure-logic tests may still colocate in `src/`
   (e.g. `tokens.test.ts`); only route-component tests must sit outside `app/`.
5. **Added `format` to the gate.** Not required by `PLAN.md`, but cheap and keeps
   the tree consistent. The four-step gate is typecheck · lint · format · test.

### Notes for later phases

- `.vscode/settings.json` (personal Peacock editor colors) is intentionally left
  untracked, consistent with the governing-docs PR.
- `RNTL render()` is **async** in v14 — always `await render(...)` before
  querying `screen`. The new `test-renderer` package replaces the deprecated
  `react-test-renderer`.
- Branching: this work sits on `phase-0-foundation`, stacked on
  `docs/governing-documents` (PR #1, not yet merged to `main`). Once #1 merges,
  rebase/retarget the Phase 0 PR onto `main`.

### Exact first action for Phase 1

Install Drizzle ORM for expo-sqlite and create the schema module:
`npx expo install expo-sqlite drizzle-orm` and `npm i -D drizzle-kit`, then
create `src/db/schema.ts` defining the five tables from `PLAN.md §7` (`plants`,
`care_profiles`, `photos`, `watering_events`, `schedules`) with Drizzle, and wire
`drizzle-kit` migration generation. Start a fresh session; read `PLAN.md §6
Phase 1`, `CLAUDE.md`, and this entry.
