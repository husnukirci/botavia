/**
 * Reactive hooks and the "mark watered" action for the watering surfaces.
 * Screens read typed data and never touch SQL (CLAUDE.md §3). Backed by Drizzle
 * useLiveQuery so the due list and history update the moment a watering is logged.
 */
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';

import { db } from '@/db/client';
import {
  activeSchedulesQuery,
  logWatering,
  scheduleByPlantQuery,
  wateringHistoryQuery,
} from '@/db/queries/watering';
import type { Schedule, WateringEvent } from '@/db/schema';
import { hapticSuccess } from '@/lib/haptics';
import { dueStatus } from '@/scheduling/engine';
import { rescheduleAll } from '@/scheduling/notifications';
import { refreshWidget } from '@/scheduling/widget-bridge';

export interface DueTodayItem {
  plantId: string;
  displayName: string;
  primaryPhotoUri: string | null;
  status: 'overdue' | 'today';
}

/** Plants that are due today or overdue, overdue first. */
export function useDueToday(now: Date = new Date()): DueTodayItem[] {
  const { data } = useLiveQuery(activeSchedulesQuery(db), []);
  return data
    .flatMap((row): DueTodayItem[] => {
      if (row.nextDueAt == null || row.intervalDays == null) return [];
      const status = dueStatus(row.nextDueAt, now);
      if (status === 'upcoming') return [];
      return [
        {
          plantId: row.plantId,
          displayName: row.displayName,
          primaryPhotoUri: row.primaryPhotoUri,
          status,
        },
      ];
    })
    .sort((a, b) => (a.status === b.status ? 0 : a.status === 'overdue' ? -1 : 1));
}

export function useSchedule(plantId: string): Schedule | null {
  const { data } = useLiveQuery(scheduleByPlantQuery(db, plantId), [plantId]);
  return data[0] ?? null;
}

export function useWateringHistory(plantId: string): WateringEvent[] {
  const { data } = useLiveQuery(wateringHistoryQuery(db, plantId), [plantId]);
  return data;
}

/** Log a watering, refresh the scheduled reminders, and update the widget. */
export function markWatered(plantId: string): void {
  logWatering(db, plantId);
  hapticSuccess();
  void rescheduleAll();
  refreshWidget();
}
