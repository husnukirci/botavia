/**
 * Pure state logic for the manual create/edit plant form. No React, no DB — just
 * data in, data out — so the reducer, validation, and the mapping to a
 * `PlantInput` are unit-testable (CLAUDE.md §4, Tier 1).
 *
 * Form fields are held as trimmed-on-submit strings (what TextInput gives us);
 * `toPlantInput` converts blanks to null and parses the watering interval.
 */
import type { PlantDetail, PlantInput } from '@/db/queries/plants';

export interface PlantFormState {
  displayName: string;
  room: string;
  commonName: string;
  botanicalName: string;
  family: string;
  light: string;
  waterFrequencyDays: string;
  waterAmount: string;
  soil: string;
  tips: string;
  background: string;
}

export type PlantFormField = keyof PlantFormState;

export type PlantFormAction =
  | { type: 'setField'; field: PlantFormField; value: string }
  | { type: 'reset'; state: PlantFormState };

export function emptyPlantForm(): PlantFormState {
  return {
    displayName: '',
    room: '',
    commonName: '',
    botanicalName: '',
    family: '',
    light: '',
    waterFrequencyDays: '',
    waterAmount: '',
    soil: '',
    tips: '',
    background: '',
  };
}

/** Seed the form from an existing plant for the edit flow. */
export function plantFormFromDetail(detail: PlantDetail): PlantFormState {
  const care = detail.careProfile;
  return {
    displayName: detail.plant.displayName,
    room: detail.plant.room ?? '',
    commonName: care?.commonName ?? '',
    botanicalName: care?.botanicalName ?? '',
    family: care?.family ?? '',
    light: care?.light ?? '',
    waterFrequencyDays: care?.waterFrequencyDays != null ? String(care.waterFrequencyDays) : '',
    waterAmount: care?.waterAmount ?? '',
    soil: care?.soil ?? '',
    tips: care?.tips ?? '',
    background: care?.background ?? '',
  };
}

export function plantFormReducer(state: PlantFormState, action: PlantFormAction): PlantFormState {
  switch (action.type) {
    case 'setField':
      return { ...state, [action.field]: action.value };
    case 'reset':
      return action.state;
  }
}

/** Empty string → null; everything else trimmed. */
function blankToNull(value: string): string | null {
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}

/** Field-level validation. A field is present in the result only when invalid. */
export function plantFormErrors(state: PlantFormState): Partial<Record<PlantFormField, string>> {
  const errors: Partial<Record<PlantFormField, string>> = {};
  if (state.displayName.trim() === '') {
    errors.displayName = 'Give your plant a name.';
  }
  const days = state.waterFrequencyDays.trim();
  if (days !== '' && !/^\d+$/.test(days)) {
    errors.waterFrequencyDays = 'Enter the number of days between waterings.';
  } else if (days !== '' && Number(days) < 1) {
    errors.waterFrequencyDays = 'Water at least every day.';
  }
  return errors;
}

export function isSubmittable(state: PlantFormState): boolean {
  return Object.keys(plantFormErrors(state)).length === 0;
}

/** Convert valid form state into the typed input the query layer expects. */
export function toPlantInput(state: PlantFormState): PlantInput {
  const days = state.waterFrequencyDays.trim();
  return {
    displayName: state.displayName.trim(),
    room: blankToNull(state.room),
    care: {
      commonName: blankToNull(state.commonName),
      botanicalName: blankToNull(state.botanicalName),
      family: blankToNull(state.family),
      light: blankToNull(state.light),
      waterFrequencyDays: days === '' ? null : Number(days),
      waterAmount: blankToNull(state.waterAmount),
      soil: blankToNull(state.soil),
      tips: blankToNull(state.tips),
      background: blankToNull(state.background),
    },
  };
}
