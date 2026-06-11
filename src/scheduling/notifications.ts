/**
 * Notification I/O — the only place that touches expo-notifications, kept apart
 * from the pure engine (CLAUDE.md §3). Local notifications only; no remote push
 * (ADR-007). The planner caps the set at 64 and we cancel-all before scheduling,
 * so the pending count is fully controlled (invariant #7).
 *
 * App-only (native module) — not imported by the Node-tested layers.
 */
import * as Notifications from 'expo-notifications';

import { db } from '@/db/client';
import { listActiveSchedules } from '@/db/queries/watering';
import { planNotifications } from '@/scheduling/engine';

// Show watering reminders as a banner even when the app is foregrounded.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export async function getNotificationPermission(): Promise<boolean> {
  const { status } = await Notifications.getPermissionsAsync();
  return status === 'granted';
}

/** Granted state plus whether the OS will still show a prompt (iOS asks once). */
export async function getNotificationPermissionState(): Promise<{
  granted: boolean;
  canAskAgain: boolean;
}> {
  const { status, canAskAgain } = await Notifications.getPermissionsAsync();
  return { granted: status === 'granted', canAskAgain };
}

export async function requestNotificationPermission(): Promise<boolean> {
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

/**
 * Recompute and re-schedule all watering reminders from the current schedules.
 * Safe to call often (e.g. on every app foreground and after a watering) — it
 * cancels the existing set first. No-op without permission.
 */
export async function rescheduleAll(now: Date = new Date()): Promise<void> {
  if (!(await getNotificationPermission())) return;

  const schedules = listActiveSchedules(db);
  const names = new Map(schedules.map((s) => [s.plantId, s.displayName]));
  const planned = planNotifications(schedules, { now });

  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const notification of planned) {
    const name = names.get(notification.plantId) ?? 'Your plant';
    await Notifications.scheduleNotificationAsync({
      content: { title: 'Water day', body: `${name} is ready for a drink.` },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: notification.fireAt,
      },
    });
  }
}
