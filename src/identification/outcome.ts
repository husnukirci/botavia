/**
 * Pure mapping from a validated result or an HTTP response to an
 * `IdentificationOutcome`. Kept free of IO so the branch logic is unit-testable
 * (CLAUDE.md §4).
 */
import { IdentificationResult } from '@/identification/schema';
import type { IdentificationOutcome } from '@/identification/types';

/** A plant result with no candidates is treated as a failure, not a suggestion. */
export function resultToOutcome(result: IdentificationResult): IdentificationOutcome {
  if (!result.isPlant) return { status: 'not_plant' };
  if (result.candidates.length === 0) return { status: 'error' };
  return { status: 'identified', candidates: result.candidates, careProfile: result.careProfile };
}

/** Map the Worker's HTTP response (status + parsed body) to an outcome. */
export function httpToOutcome(
  status: number,
  body: unknown,
  retryAfterHeader: string | null,
): IdentificationOutcome {
  if (status === 200) {
    const parsed = IdentificationResult.safeParse(body);
    return parsed.success ? resultToOutcome(parsed.data) : { status: 'error' };
  }
  if (status === 429) {
    const seconds = retryAfterHeader ? Number(retryAfterHeader) : NaN;
    return { status: 'rate_limited', retryAfterSeconds: Number.isFinite(seconds) ? seconds : null };
  }
  return { status: 'error' };
}
