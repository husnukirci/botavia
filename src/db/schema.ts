/**
 * Drizzle schema — the shape of Botavia's domain data. SQLite is the source of
 * truth for everything here (architecture invariant #1).
 *
 * Conventions:
 * - Text UUID primary keys, generated client-side (see db/ids), so rows can be
 *   created offline and stay collision-free if optional sync ever lands
 *   (ADR-008 backlog).
 * - Timestamps are stored as integer epoch-ms and surface as `Date`.
 * - Child rows cascade-delete with their plant.
 *
 * This module imports only from `drizzle-orm/sqlite-core` so drizzle-kit can
 * load it under Node at migration-generation time — keep it free of native deps.
 */
import { sql } from 'drizzle-orm';
import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

/** How a plant entry came to exist. */
export const IDENTIFICATION_STATUS = ['manual', 'ai_confirmed', 'ai_pending_retry'] as const;
export type IdentificationStatus = (typeof IDENTIFICATION_STATUS)[number];

/** Where a care profile's contents came from. */
export const CARE_PROFILE_SOURCE = ['manual', 'ai', 'edited'] as const;
export type CareProfileSource = (typeof CARE_PROFILE_SOURCE)[number];

export const plants = sqliteTable('plants', {
  id: text('id').primaryKey(),
  displayName: text('display_name').notNull(),
  speciesRef: text('species_ref'),
  room: text('room'),
  primaryPhotoId: text('primary_photo_id'),
  identificationStatus: text('identification_status', { enum: IDENTIFICATION_STATUS })
    .notNull()
    .default('manual'),
  createdAt: integer('created_at', { mode: 'timestamp_ms' })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

export const careProfiles = sqliteTable('care_profiles', {
  id: text('id').primaryKey(),
  // One care profile per plant in the MVP.
  plantId: text('plant_id')
    .notNull()
    .unique()
    .references(() => plants.id, { onDelete: 'cascade' }),
  commonName: text('common_name'),
  botanicalName: text('botanical_name'),
  family: text('family'),
  light: text('light'),
  waterFrequencyDays: integer('water_frequency_days'),
  waterAmount: text('water_amount'),
  soil: text('soil'),
  tips: text('tips'),
  background: text('background'),
  source: text('source', { enum: CARE_PROFILE_SOURCE }).notNull().default('manual'),
  createdAt: integer('created_at', { mode: 'timestamp_ms' })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

export const photos = sqliteTable('photos', {
  id: text('id').primaryKey(),
  plantId: text('plant_id')
    .notNull()
    .references(() => plants.id, { onDelete: 'cascade' }),
  fileUri: text('file_uri').notNull(),
  isPrimary: integer('is_primary', { mode: 'boolean' }).notNull().default(false),
  createdAt: integer('created_at', { mode: 'timestamp_ms' })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

export const wateringEvents = sqliteTable('watering_events', {
  id: text('id').primaryKey(),
  plantId: text('plant_id')
    .notNull()
    .references(() => plants.id, { onDelete: 'cascade' }),
  wateredAt: integer('watered_at', { mode: 'timestamp_ms' })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
  note: text('note'),
});

export const schedules = sqliteTable('schedules', {
  id: text('id').primaryKey(),
  plantId: text('plant_id')
    .notNull()
    .unique()
    .references(() => plants.id, { onDelete: 'cascade' }),
  nextDueAt: integer('next_due_at', { mode: 'timestamp_ms' }),
  intervalDays: integer('interval_days'),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
});

// Row types inferred from the schema — the typed currency of the query layer.
export type Plant = typeof plants.$inferSelect;
export type NewPlant = typeof plants.$inferInsert;
export type CareProfile = typeof careProfiles.$inferSelect;
export type NewCareProfile = typeof careProfiles.$inferInsert;
export type Photo = typeof photos.$inferSelect;
export type NewPhoto = typeof photos.$inferInsert;
export type WateringEvent = typeof wateringEvents.$inferSelect;
export type NewWateringEvent = typeof wateringEvents.$inferInsert;
export type Schedule = typeof schedules.$inferSelect;
export type NewSchedule = typeof schedules.$inferInsert;
