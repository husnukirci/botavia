import { Stack, useLocalSearchParams, useRouter } from 'expo-router';

import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { StateMessage } from '@/components/state-message';
import { db } from '@/db/client';
import { updatePlant, type PlantInput } from '@/db/queries/plants';
import { plantFormFromDetail } from '@/plants/form';
import { PlantForm } from '@/plants/plant-form';
import { usePlantDetail } from '@/plants/use-plants';

export default function EditPlantScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const state = usePlantDetail(id);

  const handleSave = (input: PlantInput) => {
    updatePlant(db, id, input);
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
