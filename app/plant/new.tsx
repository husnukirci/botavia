import { Stack, useRouter } from 'expo-router';

import { Screen } from '@/components/screen';
import { db } from '@/db/client';
import { addPhoto, createPlant, type PlantInput } from '@/db/queries/plants';
import { emptyPlantForm } from '@/plants/form';
import { PlantForm } from '@/plants/plant-form';

export default function NewPlantScreen() {
  const router = useRouter();

  const handleCreate = (input: PlantInput, newPhotoUri: string | null) => {
    const id = createPlant(db, input);
    if (newPhotoUri) addPhoto(db, { plantId: id, fileUri: newPhotoUri, makePrimary: true });
    // Replace so Back from the new plant returns to the list, not this form.
    router.replace(`/plant/${id}`);
  };

  return (
    <>
      <Stack.Screen options={{ title: 'Add plant', presentation: 'modal' }} />
      <Screen scroll>
        <PlantForm initial={emptyPlantForm()} submitLabel="Save plant" onSubmit={handleCreate} />
      </Screen>
    </>
  );
}
