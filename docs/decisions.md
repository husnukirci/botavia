# Architecture Decision Records — Botavia

Decisions are recorded in [Nygard format](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions).
Status is one of: Proposed, Accepted, Superseded. Once Accepted, an ADR is
immutable; to change a decision, add a new ADR that supersedes it.

---

## ADR-001 — Expo (managed-ish) with React Native and the New Architecture

**Status:** Accepted. The specific SDK/RN version pin is superseded by ADR-013;
the rest (Expo managed workflow, New Architecture, Expo Modules, EAS, config
plugins over ejecting) stands.

**Context.** Botavia targets iOS first but should stay Android-ready, must ship
to stores, and is built solo. It also needs at least one real native module.

**Decision.** Use Expo SDK 53 with React Native 0.79 and the New Architecture
enabled, leveraging Expo Modules for native code and EAS for builds. Use config
plugins rather than ejecting.

**Consequences.** Fast cross-platform progress and a first-class build/release
pipeline (EAS), at the cost of some bleeding-edge native libraries needing
config plugins or custom modules. The native widget (ADR-010) is built as an
Expo Module, which keeps us in the managed workflow while still writing Swift.

---

## ADR-002 — SQLite + Drizzle as the source of truth; Zustand for UI state only

**Status:** Accepted

**Context.** The domain is relational (plants, photos, care profiles, watering
events, schedules) and the watering history must persist and be queryable. A
key-value store would force manual relational logic.

**Decision.** Persist all domain data in expo-sqlite, accessed through Drizzle
ORM with typed schema and migrations. Zustand holds only ephemeral/UI/session
state and selectors over query results.

**Consequences.** Strong typing and real queries (e.g. "average days between
waterings") become trivial later. Cost: migrations must be managed deliberately.
This split is architecture invariant #1.

---

## ADR-003 — Claude vision for identification *and* care profile in one call

**Status:** Accepted

**Context.** The product is not "name this plant" — it's "create a complete,
actionable care entry from one photo." Dedicated plant-ID APIs (Pl@ntNet,
Plant.id) identify species well but do not return a usable care profile;
care data would require a second source or a maintained table.

**Decision.** Use a single Claude vision call that returns both identification
candidates (with confidence) and a structured care profile as validated JSON.

**Consequences.** One network hop, one vendor, complete output, and a path to
reuse the same pipeline for future diagnosis features. Multilingual output and
tone control come for free. Cost: accuracy on ambiguous specimens is lower than
a purpose-built classifier; mitigated by ADR-005 (confidence-aware UX) and
ADR-006 (provider interface). Considered and rejected: a hybrid (Pl@ntNet for ID
+ Claude for care) — two vendors, two failure modes, attribution requirements,
slower flow; wrong trade-off for an MVP. Revisit if ID-accuracy complaints
materialize.

---

## ADR-004 — Stateless Cloudflare Worker proxy for all AI calls

**Status:** Accepted

**Context.** API keys cannot ship in a mobile binary (trivially extractable).
The app needs a server seam for the Claude call, but Botavia must avoid any
component that bills monthly or carries operational/GDPR weight.

**Decision.** Route identification through a stateless Cloudflare Worker (free
tier). It holds the key as a secret, forwards the image to Claude, validates and
returns the JSON, and enforces a per-device rate limit. It stores nothing.

**Consequences.** Key stays secret (invariant #2); cost stays at zero on the
free tier; no database, no user data at rest, minimal privacy surface. Cost: one
small piece of infrastructure to deploy and monitor. This is the *only* server
component (invariant #6).

---

## ADR-005 — Confirm-before-create, confidence-aware identification UX

**Status:** Accepted

**Context.** AI can be confidently wrong. Silently creating entries from model
output would produce a collection the user doesn't trust.

**Decision.** Identification yields a *suggestion* (top candidate + up to two
alternates, each with a confidence signal) and a care-profile preview. A plant
entry is created only on explicit user action: Apply, Apply & edit, or Not my
plant (→ manual entry). Low-confidence results lead with alternates and softer
copy; not-a-plant results are rejected kindly.

**Consequences.** Users stay in control and trust the data; the failure surface
is graceful. This is architecture invariants #3 and #4.

---

## ADR-006 — Identification behind an `IdentificationProvider` interface

**Status:** Accepted

**Context.** The ID backend may change (add Pl@ntNet cross-check, swap models,
add a fallback). Screens must not depend on Claude/Worker specifics.

**Decision.** Define an `IdentificationProvider` interface; ship a
`ClaudeWorkerProvider`. Screens depend only on the interface.

**Consequences.** Backend is swappable without touching UI; a second provider
becomes a plug-in, not a rewrite. Slight upfront indirection cost.

---

## ADR-007 — Local notifications only; windowing scheduler for the 64-cap

**Status:** Accepted

**Context.** Watering reminders are time-based and per-device. Push
infrastructure would add a server, cost, and data handling for zero benefit.
iOS caps pending *local* notifications at 64, so naive per-plant scheduling
breaks for users with many plants.

**Decision.** Use only local scheduled notifications (expo-notifications). A
scheduling engine windows the next N days, schedules within the cap, and
reschedules on every app foreground. The cap logic is a pure, unit-tested core
separated from notification I/O.

**Consequences.** Zero push cost and no server (invariant #6); correctness under
the cap is provable by test (invariant #7). Cost: reminders refresh on app open
rather than being scheduled infinitely far ahead — acceptable for this use case.

---

## ADR-008 — No accounts, no cloud sync in MVP (local-first)

**Status:** Accepted

**Context.** Accounts and sync bring auth, a backend, GDPR obligations, and
recurring cost — all contrary to the positioning and the zero-cost constraint.

**Decision.** MVP is fully local and account-free. Data lives on-device in
SQLite and the filesystem. Optional encrypted sync is a Phase 6+ backlog item.

**Consequences.** Strong privacy story, trivial privacy labels, no recurring
cost, fastest path to ship. Cost: no multi-device or backup story at launch
(documented limitation; revisit in backlog).

---

## ADR-009 — TypeScript strict, with `noUncheckedIndexedAccess`

**Status:** Accepted

**Context.** Portfolio-grade code and a relational data layer benefit from
maximum compile-time safety; this is also a signal to reviewers.

**Decision.** `strict: true` plus `noUncheckedIndexedAccess`. No `any` to silence
errors; `@ts-ignore` only with a justifying comment.

**Consequences.** Fewer runtime surprises, especially around array/record access
in the data layer. Cost: occasional extra narrowing. Enforced by `CLAUDE.md` §1.

---

## ADR-010 — Native module via Expo Modules for the iOS widget

**Status:** Accepted

**Context.** The app needs a genuine native-module surface (portfolio value and,
relevant to its origin, the kind of work a mobile lead does), and a "plants due
today" home-screen widget is a natural, useful fit.

**Decision.** Build the iOS home-screen widget as an Expo Module in Swift,
sharing due-today data with the app. A Live Activity / Dynamic Island reminder is
a stretch within Phase 4.

**Consequences.** Real Swift/WidgetKit work without ejecting; demonstrates the
native-bridge competency. Cost: widget data-sharing (app group) and a small
amount of platform-specific code. Android widget is deferred (Phase 6+).

---

## ADR-011 — Phased build with per-phase fresh sessions and a handoff doc

**Status:** Accepted

**Context.** Long Claude Code sessions burn context and degrade focus. The build
is naturally sequential and each stage has a clean boundary.

**Decision.** Build in numbered phases (`PLAN.md` §6). Each phase runs in a fresh
session, ends in a runnable committed state, and writes a `HANDOFF.md` entry. The
next session reads `PLAN.md` + `CLAUDE.md` + latest `HANDOFF.md`, not full
history.

**Consequences.** Cheaper, more focused sessions; clear resumption points. Cost:
discipline required to keep `HANDOFF.md` accurate — enforced by the definition
of done.

---

## ADR-012 — React Query deliberately not adopted for MVP

**Status:** Accepted

**Context.** A server-cache library (React Query / TanStack Query) is a common
default, but Botavia's data is local SQLite, not a remote API, and the only
network call (identification) is a one-shot request, not cached server state.

**Decision.** Do not adopt React Query for MVP. Use Drizzle query hooks for local
data and a plain async call (through the provider) for identification.

**Consequences.** Fewer moving parts, smaller bundle, no cache layer to reason
about for data that already lives locally. Revisit only if/when remote synced
state (ADR-008 successor) is introduced.

---

## ADR-013 — Build on the current stable Expo SDK, not a fixed version pin

**Status:** Accepted. Supersedes the SDK/RN version pin in ADR-001.

**Context.** ADR-001 and `PLAN.md §3` lock Expo SDK 53 / React Native 0.79 /
React 19. By the time Phase 0 was scaffolded (mid-2026) SDK 53 was a year old and
the standard tooling (`create-expo-app@latest`) no longer produces it cleanly; it
resolves to SDK 56 (RN 0.85, React 19). `CLAUDE.md §8` directs us to follow
reality when it contradicts the plan, and to record a structural deviation as an
ADR.

**Decision.** Pin to the **current stable Expo SDK at scaffold time** rather than
a fixed historical version. Phase 0 builds on **SDK 56**. The managed-workflow
choices from ADR-001 are unchanged. Track the SDK with Expo's own upgrade
guidance; a major SDK bump after launch is a deliberate, tested step, not an
automatic one.

**Consequences.** We get current libraries, security fixes, and supported
tooling, and avoid fighting the installer to recreate an old SDK. New
Architecture remains default-on, so no architecture invariant moves. Cost: the
exact version numbers in `PLAN.md §3` are now indicative, not literal — read them
as "Expo managed, current stable SDK, New Architecture on." Pinning a specific
SDK would itself now require a superseding ADR. Knock-on version choices that
follow from SDK 56 (Jest on the 29 line that `jest-expo` targets, ESLint 9 for
`eslint-config-expo` compatibility, and an `.npmrc` `legacy-peer-deps` for the
React 19 peer tree) are implementation details recorded in the Phase 0
`HANDOFF.md`, not separate decisions.

---

## ADR-014 — Ephemeral rate-limit counters in Workers KV (refines ADR-004)

**Status:** Accepted. Refines, does not supersede, ADR-004.

**Context.** ADR-004 specifies a stateless Worker that "stores nothing" *and*
"enforces a per-device rate limit." Those pull in opposite directions: a real
per-device daily cap — the plan's cost ceiling (`PLAN.md §6` Phase 2) — needs a
counter that survives between requests. Cloudflare's native rate-limit binding
only supports short windows (seconds), not a daily quota, so it can't express
"10/day per device."

**Decision.** Keep one piece of state: a per-device daily counter in Workers KV,
keyed by an opaque per-install device id and the UTC date, expiring at UTC
midnight. No domain data, no user content, no request/response bodies are ever
stored — only an integer count per device per day. "Stores nothing" in ADR-004
is refined to "stores no domain or user data."

**Consequences.** The daily cap (abuse guard + cost ceiling) becomes real and
enforceable. KV's free tier keeps recurring cost at zero (invariant #6 holds).
The counter is best-effort (KV is eventually consistent), which is acceptable for
a soft cost ceiling — it is not a transactional limit. The Worker remains
stateless with respect to everything that matters: it can be redeployed or scaled
freely, and losing the KV namespace only resets quotas. Considered and rejected:
the native binding (can't do daily windows) and a Durable Object (heavier, and
its consistency guarantees aren't needed for a soft cap).
---

## ADR-015 — Widget extension target via `@bacons/apple-targets` (extends ADR-010)

**Status:** Accepted. Extends ADR-010.

**Context.** ADR-010 commits to an iOS "plants due today" widget built with
Expo Modules in Swift. An Expo Module covers the *app* target only; a
home-screen widget additionally needs a **WidgetKit extension target** in the
Xcode project, and under CNG something must create that target on every
prebuild. Hand-writing that config plugin means ~300+ lines of fragile
pbxproj-mutation code we would own across SDK upgrades — the plugin, not the
widget, would become the riskiest code in the repo. Invariant #6 (no avoidable
dependencies) demands the trade-off be weighed explicitly.

**Decision.** Use `@bacons/apple-targets` (the de-facto standard config plugin
for declaring Apple extension targets under prebuild) to generate the widget
extension target from a declarative `targets/widget/` folder. We still write
all the Swift ourselves: the WidgetKit/SwiftUI widget in the target, and a
local Expo Module that shares due-today data through an App Group — that
module remains the ADR-010 native-bridge showcase.

**Consequences.** The managed workflow survives (`ios/` stays generated,
invariant from ADR-001); the dependency is dev-time only, free, and replaces a
large maintenance liability rather than 30 lines of code. Testing moves from
Expo Go to a local development build (`npx expo run:ios`) because Expo Go
cannot host app extensions — a one-time workflow change, recorded in
`HANDOFF.md`. Considered and rejected: a hand-written config plugin (we'd own
the fragile part) and deferring the widget (fails the Phase 4 exit criteria).
