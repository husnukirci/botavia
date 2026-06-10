import { z } from 'zod';

/**
 * The structured shape Claude must return, and the contract the app validates
 * again on receipt. Kept in sync with the app's copy in
 * `src/identification/schema.ts` (the two deploy separately, so each validates
 * independently — defence in depth against untrusted input).
 */

export const Confidence = z.enum(['high', 'medium', 'low']);

export const Candidate = z.object({
  commonName: z.string(),
  botanicalName: z.string().nullable(),
  confidence: Confidence,
});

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

export const IdentificationResult = z.object({
  // false when the photo isn't a plant (or can't be read as one).
  isPlant: z.boolean(),
  // Best first; the handler caps this at three.
  candidates: z.array(Candidate),
  // Care profile for the top candidate; null when not a plant.
  careProfile: CareProfile.nullable(),
});

export type IdentificationResult = z.infer<typeof IdentificationResult>;

/** Accepted request body for POST /identify. */
export const IdentifyRequest = z.object({
  image: z.string().min(1), // base64, no data: URI prefix
  mediaType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
  language: z.string().optional(),
});

export type IdentifyRequest = z.infer<typeof IdentifyRequest>;
