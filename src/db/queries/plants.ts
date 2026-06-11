/**
 * Typed query layer for plants and their care profiles and photos. Screens call
 * these (or hooks built on them) — never raw SQL (CLAUDE.md §3).
 *
 * Every function takes the `db` handle as its first argument so the critical
 * paths can be exercised in Node against an in-memory database (CLAUDE.md §4,
 * Tier 1).
 */
import { desc, eq, sql } from 'drizzle-orm';

import { newId } from '@/db/ids';
import { deriveSchedule } from '@/db/queries/watering';
import { careProfiles, photos, plants } from '@/db/schema';
import type { CareProfile, Photo, Plant } from '@/db/schema';
import type { Database } from '@/db/types';

/** Editable care-profile fields. `null` means "not filled in". */
export interface CareInput {
  commonName: string | null;
  botanicalName: string | null;
  family: string | null;
  light: string | null;
  waterFrequencyDays: number | null;
  waterAmount: string | null;
  soil: string | null;
  tips: string | null;
  background: string | null;
}

/** Everything the manual create/edit form collects for one plant. */
export interface PlantInput {
  displayName: string;
  room: string | null;
  care: CareInput;
}

/** A row in the collection list: identity plus its primary photo, if any. */
export interface PlantListItem {
  id: string;
  displayName: string;
  room: string | null;
  primaryPhotoUri: string | null;
}

/** A plant with its care profile and photos — everything the detail screen needs. */
export interface PlantDetail {
  plant: Plant;
  careProfile: CareProfile | null;
  photos: Photo[];
}

/** Create a plant and its care profile in one transaction. Returns the new id. */
export function createPlant(db: Database, input: PlantInput): string {
  const plantId = newId();
  db.transaction((tx) => {
    tx.insert(plants)
      .values({
        id: plantId,
        displayName: input.displayName,
        room: input.room,
        identificationStatus: 'manual',
      })
      .run();
    tx.insert(careProfiles)
      .values({ id: newId(), plantId, ...input.care, source: 'manual' })
      .run();
  });
  deriveSchedule(db, plantId);
  return plantId;
}

/** Update a plant's identity and care profile. Bumps `updatedAt` on both. */
export function updatePlant(db: Database, plantId: string, input: PlantInput): void {
  const now = new Date();
  db.transaction((tx) => {
    tx.update(plants)
      .set({ displayName: input.displayName, room: input.room, updatedAt: now })
      .where(eq(plants.id, plantId))
      .run();
    tx.update(careProfiles)
      .set({ ...input.care, source: 'edited', updatedAt: now })
      .where(eq(careProfiles.plantId, plantId))
      .run();
  });
  deriveSchedule(db, plantId, now);
}

/**
 * Delete a plant. Cascades to its care profile, photos, watering events, and
 * schedule. Returns the file URIs of the removed photos so the caller can clean
 * up the files on disk (the query layer owns rows, not the filesystem).
 */
export function deletePlant(db: Database, plantId: string): string[] {
  const removed = db
    .select({ fileUri: photos.fileUri })
    .from(photos)
    .where(eq(photos.plantId, plantId))
    .all();
  db.delete(plants).where(eq(plants.id, plantId)).run();
  return removed.map((row) => row.fileUri);
}

// --- Query builders ---------------------------------------------------------
// Returned unexecuted so the reactive hooks (useLiveQuery) and the executed
// helpers below share one definition.

/** The collection list, each row with its primary photo URI, newest first. */
export function plantListQuery(db: Database) {
  return (
    db
      .select({
        id: plants.id,
        displayName: plants.displayName,
        room: plants.room,
        primaryPhotoUri: photos.fileUri,
      })
      .from(plants)
      .leftJoin(photos, eq(photos.id, plants.primaryPhotoId))
      // Order by insertion (rowid), so "newest first" is deterministic even when
      // createdAt ties at second resolution.
      .orderBy(sql`plants.rowid desc`)
  );
}

export function plantRowQuery(db: Database, plantId: string) {
  return db.select().from(plants).where(eq(plants.id, plantId));
}

export function careProfileQuery(db: Database, plantId: string) {
  return db.select().from(careProfiles).where(eq(careProfiles.plantId, plantId));
}

export function plantPhotosQuery(db: Database, plantId: string) {
  return db
    .select()
    .from(photos)
    .where(eq(photos.plantId, plantId))
    .orderBy(desc(photos.createdAt));
}

// --- Executed reads ----------------------------------------------------------

/** The whole collection, each with its primary photo URI, newest first. */
export function listPlants(db: Database): PlantListItem[] {
  return plantListQuery(db).all();
}

/** One plant with its care profile and photos, or `null` if it doesn't exist. */
export function getPlantDetail(db: Database, plantId: string): PlantDetail | null {
  const plant = plantRowQuery(db, plantId).get();
  if (!plant) return null;

  const careProfile = careProfileQuery(db, plantId).get() ?? null;
  const plantPhotos = plantPhotosQuery(db, plantId).all();

  return { plant, careProfile, photos: plantPhotos };
}

/**
 * Attach a photo to a plant. When `makePrimary` is set, it becomes the plant's
 * primary photo and any previous primary is cleared. Returns the new photo id.
 */
export function addPhoto(
  db: Database,
  args: { plantId: string; fileUri: string; makePrimary: boolean },
): string {
  const photoId = newId();
  db.transaction((tx) => {
    if (args.makePrimary) {
      tx.update(photos).set({ isPrimary: false }).where(eq(photos.plantId, args.plantId)).run();
    }
    tx.insert(photos)
      .values({
        id: photoId,
        plantId: args.plantId,
        fileUri: args.fileUri,
        isPrimary: args.makePrimary,
      })
      .run();
    if (args.makePrimary) {
      tx.update(plants)
        .set({ primaryPhotoId: photoId, updatedAt: new Date() })
        .where(eq(plants.id, args.plantId))
        .run();
    }
  });
  return photoId;
}
