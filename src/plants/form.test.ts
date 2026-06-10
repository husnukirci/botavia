import type { PlantDetail } from '@/db/queries/plants';

import {
  emptyPlantForm,
  isSubmittable,
  plantFormErrors,
  plantFormFromDetail,
  plantFormReducer,
  toPlantInput,
} from './form';

describe('plant form reducer', () => {
  it('updates a single field and leaves the rest untouched', () => {
    const state = plantFormReducer(emptyPlantForm(), {
      type: 'setField',
      field: 'displayName',
      value: 'Fern',
    });
    expect(state.displayName).toBe('Fern');
    expect(state.room).toBe('');
  });

  it('resets to a provided state', () => {
    const seeded = { ...emptyPlantForm(), displayName: 'Seeded' };
    const state = plantFormReducer(emptyPlantForm(), { type: 'reset', state: seeded });
    expect(state).toEqual(seeded);
  });
});

describe('plant form validation', () => {
  it('requires a display name', () => {
    expect(plantFormErrors(emptyPlantForm()).displayName).toBeDefined();
    expect(isSubmittable(emptyPlantForm())).toBe(false);
  });

  it('accepts a named plant with no other fields', () => {
    const state = { ...emptyPlantForm(), displayName: 'Pothos' };
    expect(plantFormErrors(state)).toEqual({});
    expect(isSubmittable(state)).toBe(true);
  });

  it('rejects a non-numeric or zero watering interval', () => {
    const named = { ...emptyPlantForm(), displayName: 'Pothos' };
    expect(
      plantFormErrors({ ...named, waterFrequencyDays: 'weekly' }).waterFrequencyDays,
    ).toBeDefined();
    expect(plantFormErrors({ ...named, waterFrequencyDays: '0' }).waterFrequencyDays).toBeDefined();
    expect(plantFormErrors({ ...named, waterFrequencyDays: '7' })).toEqual({});
  });
});

describe('toPlantInput', () => {
  it('trims values, converts blanks to null, and parses the interval', () => {
    const state = {
      ...emptyPlantForm(),
      displayName: '  Monstera  ',
      room: '  ',
      botanicalName: ' Monstera deliciosa ',
      waterFrequencyDays: '7',
    };
    const input = toPlantInput(state);
    expect(input.displayName).toBe('Monstera');
    expect(input.room).toBeNull();
    expect(input.care.botanicalName).toBe('Monstera deliciosa');
    expect(input.care.waterFrequencyDays).toBe(7);
    expect(input.care.family).toBeNull();
  });
});

describe('plantFormFromDetail', () => {
  it('seeds the form from an existing plant, stringifying the interval', () => {
    const detail: PlantDetail = {
      plant: {
        id: 'p1',
        displayName: 'Monstera',
        speciesRef: null,
        room: 'Hallway',
        primaryPhotoId: null,
        identificationStatus: 'manual',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      careProfile: {
        id: 'c1',
        plantId: 'p1',
        commonName: null,
        botanicalName: 'Monstera deliciosa',
        family: null,
        light: null,
        waterFrequencyDays: 7,
        waterAmount: null,
        soil: null,
        tips: null,
        background: null,
        source: 'manual',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      photos: [],
    };
    const state = plantFormFromDetail(detail);
    expect(state.displayName).toBe('Monstera');
    expect(state.room).toBe('Hallway');
    expect(state.botanicalName).toBe('Monstera deliciosa');
    expect(state.waterFrequencyDays).toBe('7');
    expect(state.commonName).toBe('');
  });
});
