/* eslint-disable @typescript-eslint/no-redeclare -- Zod idiom: each schema's value and its inferred type intentionally share a name. */
/**
 * The identification response shape, validated again on the app side — the
 * Worker output is untrusted network input (defence in depth, ADR-006). Kept in
 * sync with `worker/src/schema.ts`; the two deploy separately.
 */
import { z } from 'zod';

export const Confidence = z.enum(['high', 'medium', 'low']);
export type Confidence = z.infer<typeof Confidence>;

export const Candidate = z.object({
  commonName: z.string(),
  botanicalName: z.string().nullable(),
  confidence: Confidence,
});
export type Candidate = z.infer<typeof Candidate>;

export const CareProfile = z.object({
  commonName: z.string().nullable(),
  botanicalName: z.string().nullable(),
  family: z.string().nullable(),
  light: z.string().nullable(),
  waterFrequencyDays: z.number().int().nullable(),
  waterAmount: z.string().nullable(),
  soil: z.string().nullable(),
  tips: z.string().nullable(),
  background: z.string().nullable(),
});
export type CareProfile = z.infer<typeof CareProfile>;

export const IdentificationResult = z.object({
  isPlant: z.boolean(),
  candidates: z.array(Candidate),
  careProfile: CareProfile.nullable(),
});
export type IdentificationResult = z.infer<typeof IdentificationResult>;
