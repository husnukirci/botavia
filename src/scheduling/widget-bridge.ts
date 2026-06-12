/**
 * Widget I/O — the only caller of the BotaviaWidget native module (mirrors how
 * `notifications.ts` owns expo-notifications). Rebuilds the due-today snapshot
 * and hands it to the home-screen widget through the App Group; a silent no-op
 * wherever the module isn't linked (Android, Expo Go).
 *
 * App-only (native modules) — not imported by the Node-tested layers.
 */
import { requireOptionalNativeModule } from 'expo-modules-core';

import { db } from '@/db/client';
import { listActiveSchedules } from '@/db/queries/watering';
import { buildWidgetSnapshot } from '@/scheduling/widget-snapshot';

interface BotaviaWidgetNativeModule {
  setDueSnapshot(json: string): void;
}

const native = requireOptionalNativeModule<BotaviaWidgetNativeModule>('BotaviaWidget');

/**
 * Recompute the widget's snapshot from the current schedules. Safe to call
 * often — called wherever reminders are rescheduled (DB-ready, app foreground,
 * after a watering).
 */
export function refreshWidget(now: Date = new Date()): void {
  if (!native) return;
  const snapshot = buildWidgetSnapshot(listActiveSchedules(db), now);
  native.setDueSnapshot(JSON.stringify(snapshot));
}
