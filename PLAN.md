# Botavia — Build Plan

> **Botavia — the way of plants.**
> Snap a photo of a houseplant; Botavia identifies it and fills in a complete
> care profile, then reminds you when to water. Local-first, privacy-respecting,
> no account required.

This document is the master plan that governs how Botavia is built. It is read
at the start of every Claude Code session. It defines the phases, the scope
tiers, the architecture invariants, and the risk register. `CLAUDE.md` defines
*how* to work; this defines *what* to build and *in what order*.

---

## 1. Product in one paragraph

Botavia is an offline-first mobile app (iOS first, Android-ready) for people who
own houseplants and forget to water them. The core loop: photograph a plant →
an AI vision call identifies the species and returns a structured care profile
(common/botanical name, family, light needs, watering frequency and amount,
soil, a few care tips, short background) → the user confirms or edits → Botavia
derives a watering schedule and fires local reminders → the user logs waterings,
and the next reminder recomputes. Manual plant entry is a first-class path, not
just a fallback. Everything lives on the device in SQLite; the only network call
is the identification request, routed through a thin stateless proxy so the API
key never ships in the binary.

## 2. Positioning and non-goals

**Positioning.** The anti-subscription, privacy-first plant keeper. Your plants
live on your phone. One AI call does the magic. No login wall, no social feed,
no data harvesting. This is also a portfolio piece demonstrating a production
Expo/React Native app with an AI vision feature, a real native module, and a
full release pipeline.

**Non-goals (MVP).** No cloud sync, no accounts, no social features, no plant
marketplace, no light meter, no fertilizing/misting/repotting schedules, no
plant-disease diagnosis, no Android-specific widget. These are explicitly
deferred (see Phase 6+ backlog) so the phase boundaries stay cuttable.

## 3. Tech stack (locked)

- **Runtime:** Expo SDK 53, React Native 0.79, React 19, New Architecture on
- **Language:** TypeScript, `strict` + `noUncheckedIndexedAccess`
- **Navigation:** Expo Router (file-based, typed routes)
- **State:** Zustand (UI/session state); SQLite is the source of truth for data
- **Persistence:** expo-sqlite + Drizzle ORM (typed schema + migrations)
- **AI identification:** single Claude vision call returning structured JSON,
  via a stateless Cloudflare Worker proxy (free tier). Behind an
  `IdentificationProvider` interface so the backend is swappable.
- **Notifications:** expo-notifications, *local* scheduled notifications only
- **Native module:** Expo Modules (Swift/Kotlin) for the iOS home-screen widget
  and, if time allows, a Live Activity watering reminder
- **Images:** expo-image, expo-camera / expo-image-picker, expo-file-system
- **Error tracking:** Sentry (free Developer tier)
- **Build/release:** EAS Build + EAS Submit, three channels
  (development / preview / production)
- **CI:** GitHub Actions — typecheck, lint, test on every PR

See `docs/decisions.md` for the rationale behind each choice.

## 4. Architecture invariants

These never change without a new ADR. Claude Code must treat violating them as
a build error.

1. **SQLite is the source of truth for domain data.** Zustand holds only
   ephemeral/UI state and selectors over query results, never the canonical copy.
2. **The API key never lives in the app binary.** All Claude calls go through the
   Worker proxy. No exceptions, including "just for local testing."
3. **AI never silently creates data.** Identification produces a *suggestion*; a
   plant entry is created only after explicit user confirmation.
4. **Manual entry always works.** Every AI failure path (offline, error, low
   confidence, not-a-plant, rate-limited) falls through to manual entry with the
   captured photo retained.
5. **Identification is behind an interface.** Screens depend on
   `IdentificationProvider`, never on Claude/Worker specifics.
6. **No component that bills monthly.** Architecture choices must keep recurring
   cost at zero (local notifications, on-device storage, stateless free-tier
   proxy). The only fixed costs are the developer-program fees.
7. **Notifications respect the iOS 64-pending cap.** The scheduling engine
   windows ahead and reschedules on every foreground; it never naively schedules
   one notification per plant per future watering.
8. **Offline-first.** Every screen except the identification call must function
   with no network.

## 5. Scope tiers

Every feature is tagged. When time is short, cut from the bottom.

- **MUST** — the app is not shippable without it.
- **SHOULD** — ship if it fits; cut without reworking MUST features.
- **STRETCH** — nice-to-have; first to go.

## 6. Phases

Each phase is independently executable in a **fresh Claude Code session** to
conserve context. Each ends in a **working, committed state** with the app
runnable. At the end of a phase, Claude Code writes a short `HANDOFF.md` section
(see §8) so the next session starts cold without re-reading everything.

---

### Phase 0 — Scaffold & guardrails  *(MUST)*

**Goal.** A runnable empty Expo app with all tooling, conventions, and the three
governing docs in place. No product features yet.

**Deliverables.**
- Expo SDK 53 + TypeScript strict project, Expo Router with a placeholder home
  route, New Architecture enabled.
- Path alias `@/*`, `tsconfig` strict flags, ESLint + Prettier (expo config).
- Design tokens module (`src/theme/tokens.ts`): the Botavia palette and type
  scale. Direction: calm, botanical, generous whitespace — a "field journal,"
  not a dashboard.
- GitHub Actions CI: `typecheck`, `lint`, `test` on PR and push to `main`.
- `eas.json` with development / preview / production profiles (no secrets yet).
- Test harness: Jest + React Native Testing Library, one trivial passing test.
- Seed `README.md` (uses the tagline), `.gitignore`, `LICENSE` (MIT).
- Confirm `PLAN.md`, `CLAUDE.md`, `docs/decisions.md` are present and current.

**Exit criteria.** `npm run typecheck`, `npm run lint`, `npm test` all pass in
CI. App boots to a placeholder screen in Expo Go. Commit tagged `phase-0`.

---

### Phase 1 — Data foundation & manual plant CRUD  *(MUST)*

**Goal.** The app is genuinely useful with zero AI: add a plant by hand, attach
a photo, browse and edit a collection. This de-risks everything downstream.

**Deliverables.**
- Drizzle schema + migrations for: `plants`, `care_profiles`, `photos`,
  `watering_events`, `schedules`. (Schema sketch in §7.)
- DB bootstrap, migration runner, typed query layer (`src/db/`).
- Zustand stores for UI/session state; query hooks over Drizzle.
- Photo capture (camera) and pick-from-library, stored via expo-file-system with
  the DB holding the file URI; thumbnail handling.
- Screens (Expo Router): plant **list** (collection), plant **detail**, plant
  **create/edit** form (manual), delete with confirm.
- Care-profile fields editable: names, family, light, water frequency + amount,
  soil, tips, notes.
- Empty states written in product voice (see `CLAUDE.md` writing rules).

**Exit criteria.** User can create, view, edit, and delete a plant with a photo
and a full manual care profile; data survives app restart (persisted SQLite).
Tests cover the query layer and the create/edit reducer logic. Commit `phase-1`.

---

### Phase 2 — AI identification  *(MUST)*

**Goal.** The signature feature. Photo → species suggestion + care profile →
confirm/edit/reject, all paths converging on a saved entry.

**Deliverables.**
- **Cloudflare Worker** (`/worker`, separate deploy): accepts an image, calls
  Claude vision, returns validated structured JSON (identification candidates +
  care profile). Stateless. Per-device rate limit (e.g. 10/day) as both abuse
  guard and cost ceiling. README for deploy + secret config.
- `IdentificationProvider` interface + `ClaudeWorkerProvider` implementation in
  the app. Zod (or equivalent) validation of the response shape.
- Identification flow:
  1. Capture/pick photo → 2. Analyzing state (cancellable) →
  3. Suggestion sheet: top candidate + up to 2 alternates with confidence,
     care-profile preview → 4. Actions: **Apply** / **Apply & edit** /
     **Not my plant** (→ manual entry, photo kept).
- Degraded paths: low confidence (lead with alternates, softer copy),
  not-a-plant (friendly reject), offline / error / rate-limited (→ manual entry,
  optional "retry identification later" flag).
- Strings localizable; identification prompt can request a chosen output
  language (English default).

**Exit criteria.** From a real photo the app produces a confirmable suggestion
and creates a correct, editable entry; every failure path lands the user in
manual entry without losing the photo; the key is never in the app bundle. Tests
mock the provider and cover each path. Commit `phase-2`.

---

### Phase 3 — Watering engine & reminders  *(MUST)*

**Goal.** Botavia tells you what to water today and reminds you, respecting the
platform notification cap.

**Deliverables.**
- Schedule derivation from a care profile's frequency (+ optional season hook,
  stubbed for MVP).
- **Scheduling engine** (`src/scheduling/`): windows the next N days, schedules
  local notifications within the 64-pending cap, and reschedules on every app
  foreground. Pure, unit-tested core separated from the notifications I/O.
- "Water due today" home surface; per-plant next-due display.
- Log a watering ("Watered") → recompute next due → reschedule.
- Permission request flow for notifications, with a graceful denied state.
- Watering history per plant (enables future "you usually water every 9 days").

**Exit criteria.** Scheduling a plant produces a real local notification at the
right time; logging a watering advances the schedule; the engine never exceeds
the pending-notification cap (proven by a unit test simulating many plants).
Commit `phase-3`.

---

### Phase 4 — Polish, onboarding & native widget  *(SHOULD)*

**Goal.** Make it feel finished and showcase a real native module.

**Deliverables.**
- Onboarding (first-run), settings screen, app icon + splash, refined empty/
  error states, haptics, light/dark.
- **iOS home-screen widget** via Expo Modules (Swift): "plants due today."
  This is the deliberate native-module showcase. *(STRETCH within this phase:
  a Live Activity / Dynamic Island watering reminder.)*
- Accessibility pass: labels, dynamic type, contrast, reduced motion.
- Performance: list virtualization, image memory, cold-start budget.

**Exit criteria.** First-run onboarding works; widget shows due plants and
deep-links into the app; accessibility audit passes; no jank on a mid-range
device. Commit `phase-4`.

---

### Phase 5 — Release readiness  *(SHOULD)*

**Goal.** Everything required to submit to both stores, decision to publish
left to the owner.

**Deliverables.**
- EAS production profile, signing, bundle identifiers finalized.
- Privacy manifest + App Store privacy "nutrition labels"; Play data-safety form.
  (Truthful and minimal — local-first makes this easy.)
- Store listing assets: screenshots, description (uses the tagline), keywords.
- Privacy policy page (GitHub Pages).
- Sentry wired with a real DSN; release health.
- TestFlight build; internal-testing track on Play. Submission *prepared*;
  publish is an owner decision.

**Exit criteria.** A production build passes EAS, installs via TestFlight, and a
complete (unsubmitted) store listing exists for both platforms. Commit `phase-5`.

---

### Phase 6+ — Backlog (not scheduled)

Pro unlock / paywall (RevenueCat free tier), pet-toxicity info (ASPCA-sourced,
carefully cited), seasonal watering adjustment, light meter, disease diagnosis
(reuses the vision pipeline), optional encrypted cloud sync, Android widget,
multi-language care output, propagation/repotting tracking.

## 7. Data model sketch (refined in Phase 1)

- **plants**: id, display_name, species_ref?, created_at, location/room?,
  primary_photo_id?, identification_status (`manual` | `ai_confirmed` |
  `ai_pending_retry`).
- **care_profiles**: id, plant_id, common_name, botanical_name, family, light,
  water_frequency_days, water_amount, soil, tips, background, source
  (`ai` | `manual` | `edited`).
- **photos**: id, plant_id, file_uri, created_at, is_primary.
- **watering_events**: id, plant_id, watered_at, note?.
- **schedules**: id, plant_id, next_due_at, interval_days, active.

(Exact columns/migrations are Phase 1's job; this is the shape, not the DDL.)

## 8. Session handoff protocol

To start each phase in a fresh session cheaply, at the **end** of each phase
Claude Code appends a dated entry to `HANDOFF.md` containing: what shipped, key
files touched, any deviations from this plan (with reason), and the exact
first action for the next phase. The next session reads `PLAN.md` + `CLAUDE.md`
+ the latest `HANDOFF.md` entry — not the entire history.

## 9. Risk register

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| AI misidentifies plants | Med | Med | Confidence-aware UX, top-2 alternates, mandatory user confirm, easy manual override; provider interface allows adding a second source later. |
| AI hallucinates unsafe care advice | Low | Med | Treat care profile as editable suggestion, not fact; conservative watering defaults; no medical/toxicity claims in MVP. |
| iOS 64-notification cap exceeded | Med | High | Windowing scheduler with foreground reschedule; unit test simulating many plants (invariant #7). |
| API key leakage | Low | High | Worker proxy is the only caller; invariant #2; key in Worker secret, never in app or repo. |
| Worker abuse / runaway cost | Low | Med | Per-device rate limit; free-tier ceilings; cost is bounded by design. |
| Scope creep from backlog | High | Med | Strict tiers; Phase 6+ is explicitly unscheduled; non-goals enumerated. |
| Store rejection (thin app / privacy) | Low | Med | Real utility + native widget answer guideline 4.2; truthful minimal privacy labels; local-first reduces surface. |
| Solo-maintainer burnout | Med | Med | Phases ship independently; app is useful after Phase 1; nothing later is load-bearing for core value. |

## 10. Definition of done (per phase)

Typecheck + lint + tests green in CI; exit criteria met; `HANDOFF.md` updated;
no architecture invariant violated; commit tagged `phase-N`.