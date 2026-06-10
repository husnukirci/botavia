/**
 * A one-shot handoff from the identification flow to the manual create form:
 * the kept photo and (optionally) prefilled field values. UI/session state only
 * — the canonical plant is written to SQLite on save (invariant #1). Zustand is
 * the right home for this ephemeral, cross-screen state.
 */
import { create } from 'zustand';

import type { PlantFormState } from '@/plants/form';

export interface PlantDraft {
  /** A persisted photo URI to carry into the form (kept across every path). */
  photoUri: string | null;
  /** Prefilled fields for "Apply & edit"; null when only the photo carries over. */
  seed: Partial<PlantFormState> | null;
}

interface PlantDraftState {
  draft: PlantDraft | null;
  setDraft: (draft: PlantDraft) => void;
  clearDraft: () => void;
}

export const usePlantDraftStore = create<PlantDraftState>((set) => ({
  draft: null,
  setDraft: (draft) => set({ draft }),
  clearDraft: () => set({ draft: null }),
}));
