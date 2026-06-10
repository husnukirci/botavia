/**
 * Pure mapping from an identification suggestion to the data the create flow
 * needs: a `PlantInput` for direct "Apply", or a form seed for "Apply & edit".
 * No React or DB, so both are unit-testable (CLAUDE.md §4).
 */
import type { PlantInput } from '@/db/queries/plants';
import type { Candidate, CareProfile } from '@/identification/schema';
import type { PlantFormState } from '@/plants/form';

/** The chosen candidate names the plant; the care profile fills the rest. */
export function identificationToPlantInput(
  candidate: Candidate,
  care: CareProfile | null,
): PlantInput {
  return {
    displayName: candidate.commonName,
    room: null,
    care: {
      commonName: care?.commonName ?? candidate.commonName,
      botanicalName: care?.botanicalName ?? candidate.botanicalName,
      family: care?.family ?? null,
      light: care?.light ?? null,
      waterFrequencyDays: care?.waterFrequencyDays ?? null,
      waterAmount: care?.waterAmount ?? null,
      soil: care?.soil ?? null,
      tips: care?.tips ?? null,
      background: care?.background ?? null,
    },
  };
}

/** Seed values to prefill the manual form (all strings, blanks where unknown). */
export function identificationToFormSeed(
  candidate: Candidate,
  care: CareProfile | null,
): Partial<PlantFormState> {
  return {
    displayName: candidate.commonName,
    commonName: care?.commonName ?? candidate.commonName,
    botanicalName: care?.botanicalName ?? candidate.botanicalName ?? '',
    family: care?.family ?? '',
    light: care?.light ?? '',
    waterFrequencyDays: care?.waterFrequencyDays != null ? String(care.waterFrequencyDays) : '',
    waterAmount: care?.waterAmount ?? '',
    soil: care?.soil ?? '',
    tips: care?.tips ?? '',
    background: care?.background ?? '',
  };
}
