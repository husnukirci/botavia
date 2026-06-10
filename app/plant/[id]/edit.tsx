import { Stack, useLocalSearchParams, useRouter } from 'expo-router';

import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { StateMessage } from '@/components/state-message';
import { db } from '@/db/client';
import { addPhoto, updatePlant, type PlantInput } from '@/db/queries/plants';
import { plantFormFromDetail } from '@/plants/form';
import { PlantForm } from '@/plants/plant-form';
import { usePlantDetail } from '@/plants/use-plants';

export default function EditPlantScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const state = usePlantDetail(id);

  const handleSave = (input: PlantInput, newPhotoUri: string | null) => {
    updatePlant(db, id, input);
    if (newPhotoUri) addPhoto(db, { plantId: id, fileUri: newPhotoUri, makePrimary: true });
    router.back();
  };

  return (
    <>
      <Stack.Screen options={{ title: 'Edit plant' }} />
      {state.status === 'ready' ? (
        <Screen scroll>
          <PlantForm
            initial={plantFormFromDetail(state.detail)}
            submitLabel="Save changes"
            onSubmit={handleSave}
            initialPhotoUri={
              state.detail.photos.find((p) => p.isPrimary)?.fileUri ??
              state.detail.photos[0]?.fileUri ??
              null
            }
          />
        </Screen>
      ) : (
        <Screen>
          <StateMessage
            title="This plant didn't load"
            body="Go back and open it again."
            action={<Button label="Back" onPress={() => router.back()} />}
          />
        </Screen>
      )}
    </>
  );
}
