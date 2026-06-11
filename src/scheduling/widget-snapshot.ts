/**
 * Builds the JSON snapshot the iOS home-screen widget renders. Pure — takes the
 * active schedules and `now` explicitly (CLAUDE.md §4 Tier 1); the native module
 * hands the serialized result to the widget through the App Group.
 */
import { dueStatus, daysUntilDue } from '@/scheduling/engine';

/** The widget shows at most this many rows (small + medium sizes). */
export const MAX_WIDGET_PLANTS = 6;

/** What the snapshot needs from an active schedule. */
export interface WidgetScheduleInput {
  plantId: string;
  displayName: string;
  nextDueAt: Date;
}

export interface WidgetPlant {
  id: string;
  name: string;
  /** Whole days until due; negative when overdue. */
  daysUntilDue: number;
}

/** Decoded by the widget's Swift `TimelineProvider` — keep field names in sync. */
export interface WidgetSnapshot {
  generatedAt: string;
  /** Every plant due now, even beyond the row cap — drives "+N more". */
  dueCount: number;
  plants: WidgetPlant[];
  /** Soonest future due date, for the all-watered state. Null with no upcoming. */
  nextUpcomingAt: string | null;
}

export function buildWidgetSnapshot(
  schedules: WidgetScheduleInput[],
  now: Date,
): WidgetSnapshot {
  const due: WidgetPlant[] = [];
  let nextUpcomingMs: number | null = null;

  for (const schedule of schedules) {
    if (dueStatus(schedule.nextDueAt, now) === 'upcoming') {
      const dueMs = schedule.nextDueAt.getTime();
      if (nextUpcomingMs === null || dueMs < nextUpcomingMs) nextUpcomingMs = dueMs;
    } else {
      due.push({
        id: schedule.plantId,
        name: schedule.displayName,
        daysUntilDue: daysUntilDue(schedule.nextDueAt, now),
      });
    }
  }

  due.sort((a, b) => a.daysUntilDue - b.daysUntilDue || a.name.localeCompare(b.name));

  return {
    generatedAt: now.toISOString(),
    dueCount: due.length,
    plants: due.slice(0, MAX_WIDGET_PLANTS),
    nextUpcomingAt: nextUpcomingMs === null ? null : new Date(nextUpcomingMs).toISOString(),
  };
}
