import { type ReactNode, useReducer, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { TextField } from '@/components/text-field';
import type { PlantInput } from '@/db/queries/plants';
import {
  isSubmittable,
  plantFormErrors,
  plantFormReducer,
  toPlantInput,
  type PlantFormState,
} from '@/plants/form';
import { space } from '@/theme/tokens';

interface PlantFormProps {
  initial: PlantFormState;
  submitLabel: string;
  onSubmit: (input: PlantInput) => void;
  /** Optional photo area rendered above the fields (wired by the screens). */
  photoArea?: ReactNode;
}

export function PlantForm({ initial, submitLabel, onSubmit, photoArea }: PlantFormProps) {
  const [state, dispatch] = useReducer(plantFormReducer, initial);
  const [attempted, setAttempted] = useState(false);
  const errors = plantFormErrors(state);

  const set = (field: keyof PlantFormState) => (value: string) =>
    dispatch({ type: 'setField', field, value });

  const handleSubmit = () => {
    setAttempted(true);
    if (isSubmittable(state)) onSubmit(toPlantInput(state));
  };

  return (
    <View style={styles.form}>
      {photoArea}

      <TextField
        label="Name"
        value={state.displayName}
        onChangeText={set('displayName')}
        placeholder="What do you call it?"
        error={attempted ? errors.displayName : undefined}
      />
      <TextField
        label="Room"
        value={state.room}
        onChangeText={set('room')}
        placeholder="Where does it live?"
      />

      <AppText variant="label" tone="faint" style={styles.section}>
        CARE
      </AppText>

      <TextField label="Common name" value={state.commonName} onChangeText={set('commonName')} />
      <TextField
        label="Botanical name"
        value={state.botanicalName}
        onChangeText={set('botanicalName')}
      />
      <TextField label="Family" value={state.family} onChangeText={set('family')} />
      <TextField
        label="Light"
        value={state.light}
        onChangeText={set('light')}
        placeholder="e.g. Bright, indirect"
      />
      <TextField
        label="Water every (days)"
        value={state.waterFrequencyDays}
        onChangeText={set('waterFrequencyDays')}
        keyboardType="number-pad"
        placeholder="e.g. 7"
        error={attempted ? errors.waterFrequencyDays : undefined}
      />
      <TextField
        label="Water amount"
        value={state.waterAmount}
        onChangeText={set('waterAmount')}
        placeholder="e.g. Until it drains"
      />
      <TextField label="Soil" value={state.soil} onChangeText={set('soil')} />
      <TextField label="Tips" value={state.tips} onChangeText={set('tips')} multiline />
      <TextField
        label="Background"
        value={state.background}
        onChangeText={set('background')}
        multiline
      />

      <Button label={submitLabel} onPress={handleSubmit} style={styles.submit} />
    </View>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: space.lg,
  },
  section: {
    marginTop: space.sm,
  },
  submit: {
    marginTop: space.sm,
  },
});
