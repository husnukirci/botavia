/**
 * The scheduling engine's pure core: next-due math, due status, and the
 * windowing/cap planner. No dates-from-nowhere, no notifications, no DB — every
 * function takes its inputs explicitly so the logic is exhaustively unit-testable
 * (CLAUDE.md §4 Tier 1). The notification I/O layer builds on this.
 */

const MS_PER_DAY = 86_400_000;

/** iOS caps *pending* local notifications at 64 (architecture invariant #7). */
export const MAX_PENDING_NOTIFICATIONS = 64;

/** How far ahead to schedule. Reminders refresh on every app foreground. */
export const DEFAULT_WINDOW_DAYS = 30;

/** A plant's active watering schedule. */
export interface ActiveSchedule {
  plantId: string;
  nextDueAt: Date;
  intervalDays: number;
}

/** One local notification the I/O layer should schedule. */
export interface PlannedNotification {
  plantId: string;
  fireAt: Date;
}

export type DueStatus = 'overdue' | 'today' | 'upcoming';

/** Next watering = the watering time plus the interval. */
export function nextDueFrom(wateredAt: Date, intervalDays: number): Date {
  return new Date(wateredAt.getTime() + intervalDays * MS_PER_DAY);
}

function startOfDay(date: Date): number {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Where a due date falls relative to `now`, by local calendar day. */
export function dueStatus(nextDueAt: Date, now: Date): DueStatus {
  const todayStart = startOfDay(now);
  const dueDayStart = startOfDay(nextDueAt);
  if (dueDayStart < todayStart) return 'overdue';
  if (dueDayStart === todayStart) return 'today';
  return 'upcoming';
}

/** Whole days until due (negative if overdue), by local calendar day. */
export function daysUntilDue(nextDueAt: Date, now: Date): number {
  return Math.round((startOfDay(nextDueAt) - startOfDay(now)) / MS_PER_DAY);
}

interface PlanOptions {
  now: Date;
  windowDays?: number;
  maxPending?: number;
}

/**
 * Plan the local notifications to schedule across all active plants, windowing
 * the next `windowDays` and never exceeding `maxPending` (invariant #7).
 *
 * For each plant we generate every watering occurrence that falls inside the
 * window, advancing past `now` first (a notification can't fire in the past — the
 * in-app "due today" surface covers the overdue case). All occurrences across all
 * plants are then merged, sorted soonest-first, and truncated to the cap — so the
 * nearest reminders always win when there are more than 64.
 */
export function planNotifications(
  schedules: ActiveSchedule[],
  options: PlanOptions,
): PlannedNotification[] {
  const { now } = options;
  const windowDays = options.windowDays ?? DEFAULT_WINDOW_DAYS;
  const maxPending = options.maxPending ?? MAX_PENDING_NOTIFICATIONS;

  const nowMs = now.getTime();
  const windowEndMs = nowMs + windowDays * MS_PER_DAY;
  const occurrences: PlannedNotification[] = [];

  for (const schedule of schedules) {
    if (schedule.intervalDays <= 0) continue;
    const intervalMs = schedule.intervalDays * MS_PER_DAY;

    let fireMs = schedule.nextDueAt.getTime();
    // Advance overdue/past occurrences to the next one strictly after now.
    if (fireMs <= nowMs) {
      const missed = Math.ceil((nowMs - fireMs + 1) / intervalMs);
      fireMs += missed * intervalMs;
    }

    for (; fireMs <= windowEndMs; fireMs += intervalMs) {
      occurrences.push({ plantId: schedule.plantId, fireAt: new Date(fireMs) });
    }
  }

  occurrences.sort((a, b) => a.fireAt.getTime() - b.fireAt.getTime());
  return occurrences.slice(0, maxPending);
}
