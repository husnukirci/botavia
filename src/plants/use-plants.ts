/**
 * Reactive query hooks over Drizzle. Screens consume the typed states
 * (error / empty / notFound / ready) and never touch SQL (CLAUDE.md §3).
 *
 * Backed by Drizzle's useLiveQuery, which re-runs when the underlying tables
 * change (the client enables the change listener), so create/edit/delete reflect
 * immediately without manual refresh. Local SQLite reads are synchronous, so
 * there is no separate loading state once migrations have run (gated in the root
 * layout).
 */
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';

import { db } from '@/db/client';
import {
  careProfileQuery,
  plantListQuery,
  plantPhotosQuery,
  plantRowQuery,
  type PlantDetail,
  type PlantListItem,
} from '@/db/queries/plants';

export type PlantListState =
  | { status: 'error' }
  | { status: 'empty' }
  | { status: 'ready'; items: PlantListItem[] };

export function usePlantList(): PlantListState {
  const { data, error } = useLiveQuery(plantListQuery(db), []);
  if (error) return { status: 'error' };
  if (data.length === 0) return { status: 'empty' };
  return { status: 'ready', items: data };
}

export type PlantDetailState =
  | { status: 'error' }
  | { status: 'notFound' }
  | { status: 'ready'; detail: PlantDetail };

export function usePlantDetail(plantId: string): PlantDetailState {
  const plantRow = useLiveQuery(plantRowQuery(db, plantId), [plantId]);
  const care = useLiveQuery(careProfileQuery(db, plantId), [plantId]);
  const photos = useLiveQuery(plantPhotosQuery(db, plantId), [plantId]);

  if (plantRow.error || care.error || photos.error) return { status: 'error' };

  const plant = plantRow.data[0];
  if (!plant) return { status: 'notFound' };

  return {
    status: 'ready',
    detail: { plant, careProfile: care.data[0] ?? null, photos: photos.data },
  };
}
