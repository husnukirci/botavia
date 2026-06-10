# CLAUDE.md — Working Agreement for Botavia

This file governs **how** Claude Code works in this repository. `PLAN.md`
governs *what* to build. `docs/decisions.md` records *why* the big choices were
made. Read all three at the start of a session; read the latest `HANDOFF.md`
entry to know where to resume.

Botavia is a real, store-bound product and a portfolio piece. Treat it as
production software, not a prototype.

---

## 1. Hard rules (never violate)

1. **Respect the architecture invariants in `PLAN.md` §4.** A change that breaks
   one is a build error, not a judgment call. If an invariant genuinely needs to
   change, stop and write an ADR first.
2. **The Claude API key never enters the app or the repo.** It lives only in the
   Cloudflare Worker's secret store. No keys in `.env` committed files, no keys
   in app code "temporarily."
3. **SQLite is the source of truth for domain data.** Don't cache canonical data
   in Zustand.
4. **No new monthly-billing dependency** without an ADR (invariant #6).
5. **TypeScript `strict` stays on.** No `any` to silence an error; no
   `@ts-ignore` without a one-line justification comment.
6. **Don't add a dependency to avoid writing 30 lines.** Prefer the platform and
   the stdlib. Each new dependency is a maintenance and supply-chain cost; if
   it's non-trivial, note it in the commit body and consider an ADR.
7. **Stay within the current phase.** Don't build Phase 3 features during Phase
   1. If you spot future work, note it in `HANDOFF.md`, don't do it.

## 2. Workflow per phase

1. Read `PLAN.md`, this file, `docs/decisions.md`, latest `HANDOFF.md`.
2. Restate the phase goal and exit criteria in one short paragraph before coding.
3. Work in small, reviewable commits. Keep the app runnable at each commit.
4. Write/adjust tests alongside code, not at the end (see §4).
5. At phase end: run the full gate (typecheck + lint + test), confirm exit
   criteria, append a `HANDOFF.md` entry (`PLAN.md` §8), tag `phase-N`.

## 3. Code conventions

- **Structure:** `app/` (Expo Router routes), `src/` (everything else:
  `db/`, `scheduling/`, `identification/`, `components/`, `theme/`, `stores/`,
  `lib/`). The Worker lives in `/worker`, deployed separately.
- **Components:** function components + hooks. One component per file. Props
  typed explicitly; no implicit `any`.
- **Naming:** files `kebab-case` or framework convention; types `PascalCase`;
  values `camelCase`. Names say what the user controls, not how the system works
  (see §6).
- **Imports:** use the `@/` alias for `src`. No deep relative chains.
- **Styling:** derive every color, space, radius, and type style from
  `src/theme/tokens.ts`. No hard-coded hex or magic numbers in components.
- **Data access:** screens call typed query hooks, never raw SQL inline.
- **Errors:** normalize at the boundary (the provider, the DB layer). Screens
  render typed states (`loading` / `error` / `ready` / `empty`), never raw
  exceptions.

## 4. Testing rules (tiered)

Match test effort to risk; don't chase coverage for its own sake.

- **Tier 1 — must test:** the scheduling engine's pure core (cap logic, next-due
  math), the identification response validator, the create/edit reducer logic,
  the DB query layer's critical paths.
- **Tier 2 — should test:** screen behavior for the identification flow's
  branches (apply / edit / reject / offline) with a mocked provider.
- **Tier 3 — optional:** snapshot/visual; only where stable and useful.
- Tests run in CI on every PR. A red test blocks the phase from being "done."
- Prefer testing behavior through public interfaces over implementation details.

## 5. Self-review rubric (run before each commit)

- Does this honor every architecture invariant?
- Is the key still absent from app + repo?
- Is canonical data in SQLite, not Zustand?
- Are all new states (loading/error/empty) handled and written in product voice?
- Any `any`, `@ts-ignore`, or hard-coded style that should be fixed now?
- Is this within the current phase's scope?
- Did I add a dependency I could have avoided?
- Will the next session understand this without me? (If not → `HANDOFF.md`.)

## 6. Writing rules (UI copy is design material)

- Name things by what the user controls and recognizes ("Water today," "Add
  plant"), never by system internals.
- Active voice; a control says what it does. The button that says "Add plant"
  leads to a thing called adding a plant.
- Errors explain what happened and how to fix it, in Botavia's calm voice —
  they don't apologize and aren't vague. Empty screens invite the next action.
- Tone: calm, plainspoken, lightly warm — a field journal, not a hype app. No
  exclamation spam, no emoji in UI strings unless deliberate.
- Sentence case. No filler. Each label does exactly one job.

## 7. Commit conventions

- Conventional-ish prefixes: `feat:`, `fix:`, `chore:`, `test:`, `docs:`,
  `refactor:`.
- Subject in imperative mood, ≤ 72 chars. Body explains *why* when non-obvious,
  and flags any new dependency or deviation from `PLAN.md`.
- One logical change per commit. Keep the tree green.

## 8. When unsure

- If a decision has architectural weight and isn't covered by `PLAN.md` or an
  ADR: stop, propose options with a recommendation, and write an ADR once
  decided. Don't silently set a precedent.
- If reality contradicts the plan (an API behaves differently, a cap is lower):
  follow reality, and record the deviation in `HANDOFF.md` and, if structural,
  a new ADR.
- Current context (what the code actually does) beats stale assumptions.

## 9. What "done" means

A phase is done when: exit criteria in `PLAN.md` are met; the full CI gate is
green; no invariant is violated; `HANDOFF.md` has a fresh entry; and the commit
is tagged `phase-N`. Anything less is in progress.