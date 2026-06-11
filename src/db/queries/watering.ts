/**
 * Schedule and watering-history query layer. Derives a watering schedule from a
 * plant's care profile, logs waterings and advances the schedule, and exposes
 * the active schedules the notification planner and the "due today" surface read.
 *
 * `db` is injected so the critical paths run in Node against in-memory SQLite
 * (CLAUDE.md §4 Tier 1). The next-due math lives in the pure engine.
 */
import { desc, eq } from 'drizzle-orm';

import { newId } from '@/db/ids';
import { careProfiles, photos, plants, schedules, wateringEvents } from '@/db/schema';
import type { Schedule, WateringEvent } from '@/db/schema';
import type { Database } from '@/db/types';
import { nextDueFrom } from '@/scheduling/engine';

/** An active schedule joined with its plant's display info. */
export interface DueItem {
  plantId: string;
  displayName: string;
  primaryPhotoUri: string | null;
  nextDueAt: Date;
  intervalDays: number;
}

/**
 * Create/update/deactivate a plant's schedule from its care profile's watering
 * frequency. Called after create/edit so a plant always has the right schedule.
 */
export function deriveSchedule(db: Database, plantId: string, now: Date = new Date()): void {
  const care = db.select().from(careProfiles).where(eq(careProfiles.plantId, plantId)).get();
  const interval = care?.waterFrequencyDays ?? null;
  const existing = db.select().from(schedules).where(eq(schedules.plantId, plantId)).get();

  if (interval && interval > 0) {
    if (existing) {
      db.update(schedules)
        .set({
          intervalDays: interval,
          active: true,
          // Keep the next-due date; a logged watering recomputes it with the
          // new interval.
          nextDueAt: existing.nextDueAt ?? nextDueFrom(now, interval),
        })
        .where(eq(schedules.plantId, plantId))
        .run();
    } else {
      db.insert(schedules)
        .values({
          id: newId(),
          plantId,
          intervalDays: interval,
          nextDueAt: nextDueFrom(now, interval),
          active: true,
        })
        .run();
    }
  } else if (existing) {
    // No frequency anymore — stop reminding, but keep the row/history.
    db.update(schedules).set({ active: false }).where(eq(schedules.plantId, plantId)).run();
  }
}

/** Record a watering and advance the schedule's next-due date. */
export function logWatering(
  db: Database,
  plantId: string,
  args: { wateredAt?: Date; note?: string | null } = {},
): void {
  const wateredAt = args.wateredAt ?? new Date();
  db.transaction((tx) => {
    tx.insert(wateringEvents)
      .values({ id: newId(), plantId, wateredAt, note: args.note ?? null })
      .run();
    const schedule = tx.select().from(schedules).where(eq(schedules.plantId, plantId)).get();
    if (schedule?.active && schedule.intervalDays && schedule.intervalDays > 0) {
      tx.update(schedules)
        .set({ nextDueAt: nextDueFrom(wateredAt, schedule.intervalDays) })
        .where(eq(schedules.plantId, plantId))
        .run();
    }
  });
}

export function activeSchedulesQuery(db: Database) {
  return db
    .select({
      plantId: plants.id,
      displayName: plants.displayName,
      primaryPhotoUri: photos.fileUri,
      nextDueAt: schedules.nextDueAt,
      intervalDays: schedules.intervalDays,
    })
    .from(schedules)
    .innerJoin(plants, eq(plants.id, schedules.plantId))
    .leftJoin(photos, eq(photos.id, plants.primaryPhotoId))
    .where(eq(schedules.active, true));
}

/** All active schedules with display info — for the planner and due-today UI. */
export function listActiveSchedules(db: Database): DueItem[] {
  return activeSchedulesQuery(db)
    .all()
    .flatMap((row) =>
      row.nextDueAt != null && row.intervalDays != null
        ? [
            {
              plantId: row.plantId,
              displayName: row.displayName,
              primaryPhotoUri: row.primaryPhotoUri,
              nextDueAt: row.nextDueAt,
              intervalDays: row.intervalDays,
            },
          ]
        : [],
    );
}

export function scheduleByPlantQuery(db: Database, plantId: string) {
  return db.select().from(schedules).where(eq(schedules.plantId, plantId));
}

export function getSchedule(db: Database, plantId: string): Schedule | null {
  return scheduleByPlantQuery(db, plantId).get() ?? null;
}

export function wateringHistoryQuery(db: Database, plantId: string) {
  return db
    .select()
    .from(wateringEvents)
    .where(eq(wateringEvents.plantId, plantId))
    .orderBy(desc(wateringEvents.wateredAt));
}

export function listWateringHistory(db: Database, plantId: string): WateringEvent[] {
  return wateringHistoryQuery(db, plantId).all();
}
