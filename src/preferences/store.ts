/**
 * Session-state view of persisted preferences. Hydrated once at startup so
 * screens read it synchronously; writes go through to the file.
 */
import { create } from 'zustand';

import { readPreferences, writePreferences } from '@/preferences/storage';

interface PreferencesState {
  hydrated: boolean;
  onboarded: boolean;
  hydrate: () => Promise<void>;
  completeOnboarding: () => Promise<void>;
  resetOnboarding: () => Promise<void>;
}

export const usePreferences = create<PreferencesState>((set) => ({
  hydrated: false,
  onboarded: false,
  hydrate: async () => {
    const preferences = await readPreferences();
    set({ onboarded: preferences.onboardedAt != null, hydrated: true });
  },
  completeOnboarding: async () => {
    await writePreferences({ onboardedAt: Date.now() });
    set({ onboarded: true });
  },
  resetOnboarding: async () => {
    await writePreferences({ onboardedAt: null });
    set({ onboarded: false });
  },
}));
