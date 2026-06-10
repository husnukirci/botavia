import { createMemoryDb } from '@/db/test-support/memory-db';

import {
  addPhoto,
  createPlant,
  deletePlant,
  getPlantDetail,
  listPlants,
  updatePlant,
  type PlantInput,
} from './plants';

const baseInput: PlantInput = {
  displayName: 'Monstera',
  room: 'Living room',
  care: {
    commonName: 'Swiss cheese plant',
    botanicalName: 'Monstera deliciosa',
    family: 'Araceae',
    light: 'Bright indirect',
    waterFrequencyDays: 7,
    waterAmount: 'Until it drains',
    soil: 'Well-draining aroid mix',
    tips: 'Let the top inch dry out.',
    background: null,
  },
};

describe('plant query layer', () => {
  it('creates a plant with its care profile and reads it back', () => {
    const db = createMemoryDb();
    const id = createPlant(db, baseInput);

    const detail = getPlantDetail(db, id);
    expect(detail).not.toBeNull();
    expect(detail?.plant.displayName).toBe('Monstera');
    expect(detail?.plant.identificationStatus).toBe('manual');
    expect(detail?.careProfile?.botanicalName).toBe('Monstera deliciosa');
    expect(detail?.careProfile?.waterFrequencyDays).toBe(7);
    expect(detail?.careProfile?.source).toBe('manual');
  });

  it('lists plants newest first with their primary photo', () => {
    const db = createMemoryDb();
    const first = createPlant(db, { ...baseInput, displayName: 'First' });
    const second = createPlant(db, { ...baseInput, displayName: 'Second' });
    addPhoto(db, { plantId: second, fileUri: 'file:///b.jpg', makePrimary: true });

    const list = listPlants(db);
    expect(list.map((p) => p.displayName)).toEqual(['Second', 'First']);
    expect(list[0]?.primaryPhotoUri).toBe('file:///b.jpg');
    expect(list[1]?.primaryPhotoUri).toBeNull();
    expect(first).not.toBe(second);
  });

  it('updates identity and care, marking the profile as edited', () => {
    const db = createMemoryDb();
    const id = createPlant(db, baseInput);

    updatePlant(db, id, {
      ...baseInput,
      displayName: 'Monstera (big)',
      room: 'Hallway',
      care: { ...baseInput.care, waterFrequencyDays: 10 },
    });

    const detail = getPlantDetail(db, id);
    expect(detail?.plant.displayName).toBe('Monstera (big)');
    expect(detail?.plant.room).toBe('Hallway');
    expect(detail?.careProfile?.waterFrequencyDays).toBe(10);
    expect(detail?.careProfile?.source).toBe('edited');
  });

  it('makes a new photo primary and clears the previous primary', () => {
    const db = createMemoryDb();
    const id = createPlant(db, baseInput);
    addPhoto(db, { plantId: id, fileUri: 'file:///old.jpg', makePrimary: true });
    addPhoto(db, { plantId: id, fileUri: 'file:///new.jpg', makePrimary: true });

    const detail = getPlantDetail(db, id);
    const primaries = detail?.photos.filter((p) => p.isPrimary) ?? [];
    expect(primaries).toHaveLength(1);
    expect(primaries[0]?.fileUri).toBe('file:///new.jpg');
    expect(listPlants(db)[0]?.primaryPhotoUri).toBe('file:///new.jpg');
  });

  it('cascade-deletes the care profile and photos, returning photo URIs', () => {
    const db = createMemoryDb();
    const id = createPlant(db, baseInput);
    addPhoto(db, { plantId: id, fileUri: 'file:///x.jpg', makePrimary: true });

    const removedUris = deletePlant(db, id);
    expect(removedUris).toEqual(['file:///x.jpg']);
    expect(getPlantDetail(db, id)).toBeNull();
    // A surviving care profile or photo would mean the cascade FK is off.
    expect(listPlants(db)).toHaveLength(0);
  });
});
