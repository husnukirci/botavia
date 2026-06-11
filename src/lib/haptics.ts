/**
 * Thin, safe wrappers over expo-haptics for confirming key actions. Fire and
 * forget — never throw on unsupported devices.
 */
import * as Haptics from 'expo-haptics';

function safe(promise: Promise<unknown>): void {
  promise.catch(() => {});
}

/** A satisfying confirmation — e.g. logging a watering, applying a suggestion. */
export function hapticSuccess(): void {
  safe(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
}

/** A light tap — e.g. saving a form. */
export function hapticLight(): void {
  safe(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
}

/** A cautionary buzz — e.g. confirming a destructive action. */
export function hapticWarning(): void {
  safe(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning));
}
