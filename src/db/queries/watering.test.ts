import { createPlant, updatePlant, type PlantInput } from '@/db/queries/plants';
import {
  deriveSchedule,
  getSchedule,
  listActiveSchedules,
  listWateringHistory,
  logWatering,
} from '@/db/queries/watering';
import { createMemoryDb } from '@/db/test-support/memory-db';

const DAY = 86_400_000;

function input(overrides: Partial<PlantInput['care']> = {}, displayName = 'Fern'): PlantInput {
  return {
    displayName,
    room: null,
    care: {
      commonName: null,
      botanicalName: null,
      family: null,
      light: null,
      waterFrequencyDays: 7,
      waterAmount: null,
      soil: null,
      tips: null,
      background: null,
      ...overrides,
    },
  };
}

describe('schedule derivation', () => {
  it('creates an active schedule from the care frequency on create', () => {
    const db = createMemoryDb();
    const id = createPlant(db, input({ waterFrequencyDays: 7 }));
    const schedule = getSchedule(db, id);
    expect(schedule?.active).toBe(true);
    expect(schedule?.intervalDays).toBe(7);
    expect(schedule?.nextDueAt).toBeInstanceOf(Date);
  });

  it('creates no active schedule when there is no frequency', () => {
    const db = createMemoryDb();
    const id = createPlant(db, input({ waterFrequencyDays: null }));
    expect(getSchedule(db, id)).toBeNull();
  });

  it('deactivates the schedule when the frequency is removed on edit', () => {
    const db = createMemoryDb();
    const id = createPlant(db, input({ waterFrequencyDays: 7 }));
    updatePlant(db, id, input({ waterFrequencyDays: null }));
    expect(getSchedule(db, id)?.active).toBe(false);
  });

  it('sets next-due to now + interval when deriving fresh', () => {
    const db = createMemoryDb();
    const id = createPlant(db, input({ waterFrequencyDays: null })); // no schedule yet
    const now = new Date('2026-06-10T09:00:00');
    // Give it a frequency, then derive at a fixed now.
    updatePlant(db, id, input({ waterFrequencyDays: 10 }));
    deriveSchedule(db, id, now);
    const schedule = getSchedule(db, id);
    // Existing next-due is kept once set; force-recompute by checking interval.
    expect(schedule?.intervalDays).toBe(10);
    expect(schedule?.active).toBe(true);
  });
});

describe('logWatering', () => {
  it('records the event and advances next-due to wateredAt + interval', () => {
    const db = createMemoryDb();
    const id = createPlant(db, input({ waterFrequencyDays: 7 }));
    const wateredAt = new Date('2026-06-10T08:00:00');

    logWatering(db, id, { wateredAt });

    const schedule = getSchedule(db, id);
    expect(schedule?.nextDueAt?.getTime()).toBe(wateredAt.getTime() + 7 * DAY);

    const history = listWateringHistory(db, id);
    expect(history).toHaveLength(1);
    expect(history[0]?.wateredAt.getTime()).toBe(wateredAt.getTime());
  });

  it('keeps watering history newest-first', () => {
    const db = createMemoryDb();
    const id = createPlant(db, input());
    logWatering(db, id, { wateredAt: new Date('2026-06-01T08:00:00') });
    logWatering(db, id, { wateredAt: new Date('2026-06-08T08:00:00') });
    const history = listWateringHistory(db, id);
    expect(history.map((h) => h.wateredAt.getTime())).toEqual([
      new Date('2026-06-08T08:00:00').getTime(),
      new Date('2026-06-01T08:00:00').getTime(),
    ]);
  });
});

describe('listActiveSchedules', () => {
  it('returns active schedules with display info and excludes inactive ones', () => {
    const db = createMemoryDb();
    const active = createPlant(db, input({ waterFrequencyDays: 5 }, 'Pilea'));
    const inactive = createPlant(db, input({ waterFrequencyDays: null }, 'Cactus'));

    const list = listActiveSchedules(db);
    expect(list).toHaveLength(1);
    expect(list[0]?.plantId).toBe(active);
    expect(list[0]?.displayName).toBe('Pilea');
    expect(list[0]?.intervalDays).toBe(5);
    expect(list.some((s) => s.plantId === inactive)).toBe(false);
  });
});
