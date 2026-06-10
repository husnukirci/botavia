import { Stack, useRouter } from 'expo-router';
import { useEffect } from 'react';

import { Screen } from '@/components/screen';
import { db } from '@/db/client';
import { addPhoto, createPlant, type PlantInput } from '@/db/queries/plants';
import { emptyPlantForm } from '@/plants/form';
import { PlantForm } from '@/plants/plant-form';
import { usePlantDraftStore } from '@/stores/plant-draft';

export default function NewPlantScreen() {
  const router = useRouter();
  const draft = usePlantDraftStore((s) => s.draft);
  const clearDraft = usePlantDraftStore((s) => s.clearDraft);

  // A draft arrives from the identification flow ("Apply & edit" or any fallback
  // that keeps the photo). Clear it when leaving so it never leaks into a later
  // manual add.
  useEffect(() => () => clearDraft(), [clearDraft]);

  const initial = draft?.seed ? { ...emptyPlantForm(), ...draft.seed } : emptyPlantForm();
  const draftPhotoUri = draft?.photoUri ?? null;

  const handleCreate = (input: PlantInput, newPhotoUri: string | null) => {
    const id = createPlant(db, input);
    const photoUri = newPhotoUri ?? draftPhotoUri;
    if (photoUri) addPhoto(db, { plantId: id, fileUri: photoUri, makePrimary: true });
    clearDraft();
    // Replace so Back from the new plant returns to the list, not this form.
    router.replace(`/plant/${id}`);
  };

  return (
    <>
      <Stack.Screen options={{ title: 'Add plant', presentation: 'modal' }} />
      <Screen scroll>
        <PlantForm
          initial={initial}
          initialPhotoUri={draftPhotoUri}
          submitLabel="Save plant"
          onSubmit={handleCreate}
        />
      </Screen>
    </>
  );
}
