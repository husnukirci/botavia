/**
 * Small app preferences persisted as a JSON file in the document directory
 * (no extra dependency; same approach as the device id). Not domain data —
 * SQLite remains the source of truth for that (invariant #1).
 */
import { File, Paths } from 'expo-file-system';

const FILE_NAME = 'preferences.json';

export interface Preferences {
  /** When the user finished onboarding, or null if they haven't. */
  onboardedAt: number | null;
}

const DEFAULTS: Preferences = { onboardedAt: null };

export async function readPreferences(): Promise<Preferences> {
  const file = new File(Paths.document, FILE_NAME);
  if (!file.exists) return DEFAULTS;
  try {
    return { ...DEFAULTS, ...(JSON.parse(await file.text()) as Partial<Preferences>) };
  } catch {
    return DEFAULTS;
  }
}

export async function writePreferences(preferences: Preferences): Promise<void> {
  const file = new File(Paths.document, FILE_NAME);
  if (!file.exists) file.create();
  file.write(JSON.stringify(preferences));
}
