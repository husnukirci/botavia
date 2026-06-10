import { identificationToFormSeed, identificationToPlantInput } from '@/identification/to-plant';
import type { Candidate, CareProfile } from '@/identification/schema';

const candidate: Candidate = {
  commonName: 'Snake plant',
  botanicalName: 'Dracaena trifasciata',
  confidence: 'high',
};

const care: CareProfile = {
  commonName: 'Snake plant',
  botanicalName: 'Dracaena trifasciata',
  family: 'Asparagaceae',
  light: 'Low to bright',
  waterFrequencyDays: 21,
  waterAmount: 'Sparingly',
  soil: 'Cactus mix',
  tips: 'Tolerates neglect.',
  background: null,
};

describe('identificationToPlantInput', () => {
  it('names the plant from the candidate and fills care from the profile', () => {
    const input = identificationToPlantInput(candidate, care);
    expect(input.displayName).toBe('Snake plant');
    expect(input.room).toBeNull();
    expect(input.care.family).toBe('Asparagaceae');
    expect(input.care.waterFrequencyDays).toBe(21);
  });

  it('falls back to the candidate when there is no care profile', () => {
    const input = identificationToPlantInput(candidate, null);
    expect(input.care.commonName).toBe('Snake plant');
    expect(input.care.botanicalName).toBe('Dracaena trifasciata');
    expect(input.care.family).toBeNull();
  });
});

describe('identificationToFormSeed', () => {
  it('stringifies the interval and leaves unknowns blank', () => {
    const seed = identificationToFormSeed(candidate, care);
    expect(seed.waterFrequencyDays).toBe('21');
    expect(seed.background).toBe('');
    expect(seed.family).toBe('Asparagaceae');
  });
});
