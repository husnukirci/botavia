import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { captureWithCamera, pickFromLibrary } from '@/plants/photos';
import { color, radius, space } from '@/theme/tokens';

interface PhotoPickerProps {
  uri: string | null;
  onChange: (uri: string) => void;
}

/** Choose a plant photo by camera or library. Persists and reports the URI. */
export function PhotoPicker({ uri, onChange }: PhotoPickerProps) {
  const [busy, setBusy] = useState(false);

  const choose = (source: () => Promise<string | null>) => async () => {
    setBusy(true);
    try {
      const picked = await source();
      if (picked) onChange(picked);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.container}>
      {uri ? (
        <Image source={{ uri }} style={styles.preview} contentFit="cover" transition={150} />
      ) : (
        <View style={[styles.preview, styles.placeholder]}>
          <AppText variant="bodySmall" tone="faint">
            No photo yet
          </AppText>
        </View>
      )}
      <View style={styles.actions}>
        <Button
          label="Take photo"
          variant="secondary"
          onPress={choose(captureWithCamera)}
          disabled={busy}
          style={styles.action}
        />
        <Button
          label="Choose photo"
          variant="secondary"
          onPress={choose(pickFromLibrary)}
          disabled={busy}
          style={styles.action}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: space.md,
  },
  preview: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: radius.lg,
    backgroundColor: color.surfaceSunken,
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: color.border,
  },
  actions: {
    flexDirection: 'row',
    gap: space.md,
  },
  action: {
    flex: 1,
  },
});
