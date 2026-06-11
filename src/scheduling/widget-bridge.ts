/**
 * The only caller of the BotaviaWidget native module (mirrors how
 * `notifications.ts` owns expo-notifications). Serializes the snapshot and
 * hands it to the widget through the App Group; a silent no-op wherever the
 * module isn't linked (Android, Expo Go, tests).
 */
import { requireOptionalNativeModule } from 'expo-modules-core';

import type { WidgetSnapshot } from '@/scheduling/widget-snapshot';

interface BotaviaWidgetNativeModule {
  setDueSnapshot(json: string): void;
}

const native = requireOptionalNativeModule<BotaviaWidgetNativeModule>('BotaviaWidget');

export function pushWidgetSnapshot(snapshot: WidgetSnapshot): void {
  native?.setDueSnapshot(JSON.stringify(snapshot));
}
