/**
 * The seam between the identification UI and any backend (architecture
 * invariant #5). Screens depend only on `IdentificationProvider` and
 * `IdentificationOutcome` — never on Claude or the Worker.
 */
import type { Candidate, CareProfile } from '@/identification/schema';

export interface IdentifyInput {
  /** Local file URI of the captured/picked photo. */
  imageUri: string;
  /** Output language for names and care text. Defaults to English. */
  language?: string;
  /** Lets the analyzing step be cancelled. */
  signal?: AbortSignal;
}

/**
 * Every terminal state of an identification attempt. The flow maps each to a
 * screen state; all of `not_plant` / `rate_limited` / `offline` / `error` fall
 * through to manual entry with the photo kept (invariant #4).
 */
export type IdentificationOutcome =
  | { status: 'identified'; candidates: Candidate[]; careProfile: CareProfile | null }
  | { status: 'not_plant' }
  | { status: 'rate_limited'; retryAfterSeconds: number | null }
  | { status: 'offline' }
  | { status: 'error' }
  | { status: 'canceled' };

export interface IdentificationProvider {
  identify(input: IdentifyInput): Promise<IdentificationOutcome>;
}
