# Botavia — Session Handoffs

Newest entry on top. Each entry: what shipped, key files, deviations (with
reason), and the exact first action for the next phase. The next session reads
`PLAN.md` + `CLAUDE.md` + the latest entry here — not the whole history.

---

## Phase 4 — Polish, onboarding & native widget (2026-06-12)

**Status:** complete. Tagged `phase-4`.

### What shipped

The native-module showcase plus the finish work: an iOS home-screen widget
("Water today"), full light/dark, splash, onboarding/settings/haptics (earlier
in the phase), and the states/a11y/perf pass.

- **iOS widget** (the ADR-010 deliverable, mechanism in ADR-015):
  - `src/scheduling/widget-snapshot.ts` — pure snapshot builder (Tier 1, 6
    tests): due plants sorted most-overdue-first, capped at 6 rows, full
    `dueCount` for "+N more", `nextUpcomingAt` for the all-watered state.
    Carries per-plant ISO due dates so the widget re-derives "today"/"overdue"
    when its timeline rolls past midnight with the app closed.
  - `modules/botavia-widget` — local Expo Module in Swift: writes the JSON to
    App Group `group.com.botavia.app` (key `dueSnapshot`) and reloads WidgetKit
    timelines. `src/scheduling/widget-bridge.ts` is its only caller; silent
    no-op where unlinked.
  - `targets/widget/index.swift` — WidgetKit/SwiftUI extension via
    `@bacons/apple-targets`: small + medium families, overdue labels, deep
    links (`botavia://` and `botavia://plant/<id>` per row), all-watered state
    naming the next due date. Refresh rides the notification-reschedule
    triggers (DB-ready, foreground, watered).
  - Verified live on the iPhone 17 Pro simulator: gallery → add → renders real
    snapshot data in both appearances → deep-links into the app.
- **Dark mode** (`src/theme/tokens.ts`): every semantic role is a
  `DynamicColorIOS` pair (light/dark palettes exported separately; Android
  falls back to light until Phase 6). Static `StyleSheet.create` keeps working;
  switching is live. The navigation header resolves colors in JS via
  `useColorScheme` — the native header doesn't accept dynamic colors.
- **Splash** (`expo-splash-screen` plugin): icon on paper `#F5F2EA`, dark on
  `#20231F`.
- **States/a11y/perf audit:** screens already covered loading/error/empty via
  `StateMessage`; added an accessibility label+hint to the due-today row. Lists
  are FlatList+keyExtractor, photos are expo-image, no reduce-motion-hostile
  animation exists. Cold-start measurement deferred to a Release build
  (Phase 5) — debug-build numbers mislead.

**Gate:** typecheck · lint · format · test green (54 tests).

### Key files

- `targets/widget/` (`index.swift`, `expo-target.config.js`,
  `generated.entitlements`, `Info.plist`); `modules/botavia-widget/`.
- `src/scheduling/`: `widget-snapshot.ts` (+test), `widget-bridge.ts`.
- `src/theme/tokens.ts` (light/dark palettes); `app/_layout.tsx` (nav colors,
  StatusBar auto, widget refresh); `app.json` (App Group entitlement, splash,
  `@bacons/apple-targets` plugin).

### Deviations / notes

1. **Expo Go is dead for this project** — the widget extension and local Expo
   Module require a dev build: `npx expo run:ios` (ADR-015 records the
   trade-off). After editing `targets/` or `app.json`, run
   `npx expo prebuild -p ios --clean` first: the plugin's incremental mode
   crashes when target files disappear.
2. **Widget colors are programmatic Swift, not asset-catalog colorsets.** The
   extension target never compiled its catalog (no `Assets.car` in the appex →
   blank white widget). Trait-adaptive `UIColor`s in `index.swift` mirror the
   token palettes — keep the three color sources (tokens.ts light/dark, widget
   Palette) in sync.
3. **The App Group entitlement must be declared in `expo-target.config.js`
   explicitly** — the plugin's documented auto-mirroring from app.json did not
   fire.
4. **`ios.appleTeamId` is unset** — prebuild warns; simulator builds don't
   care. Set it before any device build (Phase 5).
5. **Live Activity / Dynamic Island (stretch)** not attempted — scope guard.
6. **Toolchain:** CocoaPods 1.16.2 via Homebrew (brew was broken — stale
   2019 core tap removed, broken Ruby-2.3 `pod` binstub deleted).
7. **Custom heading font** (tokens.ts header note) remains open — small,
   self-contained polish if wanted later.

### Exact first action for Phase 5

Read `PLAN.md §6` Phase 5 (release readiness). Suggested first step: set
`ios.appleTeamId`, produce a Release build (`npx expo run:ios --configuration
Release`), and measure cold start + memory on it; then work the store-prep
checklist. Start a fresh session; read `PLAN.md §6 Phase 5`, `CLAUDE.md`, and
this entry.

---

## Phase 3 — Watering engine & reminders (2026-06-11)

**Status:** complete. Tagged `phase-3`.

### What shipped

Botavia now tells you what to water today and reminds you, respecting the iOS
64-pending-notification cap (invariant #7). All local, offline-first (ADR-007).

- **Pure scheduling core** (`src/scheduling/engine.ts`): `nextDueFrom`,
  `dueStatus`/`daysUntilDue`, and `planNotifications` — windows the next N days
  across all plants, merges occurrences soonest-first, and truncates to 64. No
  I/O. 8 tests including a 100-plants cap simulation.
- **Schedule + watering queries** (`src/db/queries/watering.ts`): `deriveSchedule`
  (from the care profile's frequency; wired into create/edit), `logWatering`
  (records + advances next-due), `listActiveSchedules`, `getSchedule`,
  `listWateringHistory`. `db`-injected, 7 tests.
- **Notification I/O** (`src/scheduling/notifications.ts`): the only
  expo-notifications caller. Permission request/state, and `rescheduleAll` —
  cancels then schedules the planner's capped list. Root layout reschedules on
  DB-ready and every app foreground.
- **UI**: home "Water today" section (overdue/today, one-tap Watered) + a
  reminder-permission banner with a graceful "enable in Settings" state; detail
  shows next-due status, a Watered action (advances schedule + reschedules), and
  last-watered history. Reactive via `useLiveQuery` hooks.

**Gate:** typecheck · lint · format · test green (47 tests). Verified on the iOS
simulator: home due-today surface, detail watering status + history, and the
permission banner all render against live data.

### Key files

- `src/scheduling/`: `engine.ts`, `notifications.ts`, `use-watering.ts`,
  `notification-banner.tsx`, `water-today-section.tsx`.
- `src/db/queries/watering.ts`; `app/index.tsx`, `app/plant/[id].tsx`,
  `app/_layout.tsx`.

### Deviations / notes

1. **Schedules are derived on create/edit, not backfilled.** Plants created
   before Phase 3 (e.g. the seeded demo plants) have no schedule until edited —
   `deriveSchedule` didn't exist when they were made. New plants get one
   automatically. A one-time startup backfill (`deriveSchedule` for plants with a
   frequency but no schedule) is an easy follow-up if pre-Phase-3 data matters; in
   the real timeline Phase 3 ships before users have data.
2. **Notification firing isn't automatable here** — it needs a permission grant
   (a tap) and a wall-clock wait. The cap/windowing is proven by unit tests and
   the scheduling I/O is wired; to confirm a real notification, tap "Turn on
   reminders" and set a short interval. Local notifications work in Expo Go;
   remote push does not (we use none — ADR-007).
3. **Overdue plants** surface in-app ("Water today"/"Overdue by N") rather than
   firing a past-dated notification (you can't schedule one in the past); the
   planner advances them to their next future occurrence.

### Exact first action for Phase 4

Begin polish/onboarding/native-widget (`PLAN.md §6` Phase 4, SHOULD). Suggested
first step: first-run onboarding + a settings screen, then the iOS home-screen
widget ("plants due today") as an Expo Module in Swift (ADR-010) — the deliberate
native-module showcase. Start a fresh session; read `PLAN.md §6 Phase 4`,
`CLAUDE.md`, and this entry.

---

## Phase 2 — AI identification (2026-06-10)

**Status:** complete. Tagged `phase-2`.

### What shipped

The signature feature: photo → species suggestion + care preview →
confirm/edit/reject, every path converging on a saved or manually-entered plant.

- **Cloudflare Worker** (`/worker`, separate deploy): the only thing that calls
  Claude. `POST /identify` validates input, enforces a per-device daily rate
  limit (KV), sends the photo to Claude vision (model env-configurable, default
  `claude-opus-4-8`), and returns Zod-validated candidates + care profile. The
  API key lives solely in the Worker secret (invariant #2). README has the deploy
  runbook; CI typechecks it as a separate job.
- **`IdentificationProvider` interface** (invariant #5) with `ClaudeWorkerProvider`
  (resize → base64 → POST, errors normalized to typed outcomes) and `MockProvider`
  (drives tests and the dev flow with no Worker deployed). The app re-validates
  the Worker response with its own Zod schema (ADR-006).
- **Identification flow** (`app/plant/identify.tsx`): capture/pick → cancellable
  Analyzing → suggestion (top candidate + up to 2 alternates with confidence +
  care preview; low-confidence leads with softer copy, ADR-005). Apply / Apply &
  edit / Not my plant; every degraded path (not_plant / offline / error /
  rate_limited / canceled) falls through to manual entry with the photo kept
  (invariants #3, #4). The Add action now starts here; manual stays one tap away.
- **Zustand** `plant-draft` store: one-shot identify → manual-form handoff
  (UI/session state only; SQLite stays canonical, invariant #1).

**Gate:** typecheck · lint · format · test all green (30 tests; worker typechecks
in its own CI job). Verified on the iOS simulator: app boots with the new native
modules, the list and the new identify screen render.

### Key files

- `worker/`: `src/index.ts` (handler + KV rate limit), `src/identify.ts` (Claude
  call), `src/schema.ts`, `wrangler.jsonc`, `README.md`.
- `src/identification/`: `types.ts`, `schema.ts`, `outcome.ts`, `to-plant.ts`,
  `claude-worker-provider.ts`, `mock-provider.ts`, `provider.ts`, `device-id.ts`,
  `config.ts`, `suggestion-view.tsx`.
- `src/stores/plant-draft.ts`; `app/plant/identify.tsx`; `app/plant/new.tsx`
  (consumes the draft).

### Going live (owner action)

Identification uses the mock until a Worker is deployed. To enable the real one:
deploy `worker/` (see its README — `wrangler kv namespace create`, `wrangler
secret put ANTHROPIC_API_KEY`, `npm run deploy`), then set
`EXPO_PUBLIC_IDENTIFY_URL=<worker-url>/identify` for the app build. The key is
never in the app or repo.

### Deviations / decisions

1. **ADR-014** — per-device daily rate limit needs a counter, so the Worker keeps
   ephemeral counters in Workers KV; refines ADR-004's "stores nothing" to "no
   domain/user data." Free tier, so invariant #6 holds.
2. **Prompt-for-JSON + Zod** instead of structured-output helpers — this env's
   `@anthropic-ai/sdk@0.69` predates `messages.parse` / `zodOutputFormat`. Output
   is schema-validated at the boundary; swap to `output_config.format` when the
   SDK gains it.
3. New deps: `zustand` (draft handoff), `expo-image-manipulator` (resize before
   upload), `zod` (response validation, both app and worker).
4. **RNTL 14 + jest-expo limit:** only the first async `render` per test commits
   (overlapping `act`). Degraded-path screen renders are covered at the logic
   level (`outcome.test.ts`); the suggestion view has one render smoke test. Worth
   solving before Phase 4's heavier screen tests.

### Dev note (on-device testing)

`fix(db): generate ids without assuming a global crypto` — Expo Go's Hermes has
no `globalThis.crypto`, so `newId()` threw the first time an id was generated
on-device. Latent since Phase 1 (only ever verified by seeding the DB directly).

Editing source while testing on the simulator triggers Fast Refresh, which
reloads the native expo-sqlite context under live screens and surfaces
`AppContextLost: The app context has been lost` (in Drizzle's `useLiveQuery`
cleanup), resetting app state mid-flow. It's a dev-only hot-reload artifact, not
a runtime bug — but it makes manual testing confusing. **Make edits, then hand a
clean reload to test against; don't hot-reload under an active session.**

### Exact first action for Phase 3

Build the scheduling engine's pure core first: `npx expo install expo-notifications`,
then create `src/scheduling/` with the next-due math and the windowing/cap logic
(≤ 64 pending iOS notifications), separated from notification I/O, with unit tests
simulating many plants (invariant #7). Start a fresh session; read `PLAN.md §6
Phase 3`, `CLAUDE.md`, and this entry.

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
