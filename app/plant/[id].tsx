import { Image } from 'expo-image';
import { Link, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Alert, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { StateMessage } from '@/components/state-message';
import { db } from '@/db/client';
import { deletePlant, type PlantDetail } from '@/db/queries/plants';
import { deletePhotoFiles } from '@/plants/photos';
import { usePlantDetail } from '@/plants/use-plants';
import { color, radius, space } from '@/theme/tokens';

export default function PlantDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const state = usePlantDetail(id);

  const confirmDelete = () => {
    Alert.alert('Remove this plant?', 'Its care profile and photos will be removed too.', [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          const removedUris = deletePlant(db, id);
          deletePhotoFiles(removedUris);
          router.back();
        },
      },
    ]);
  };

  if (state.status === 'error') {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Plant' }} />
        <StateMessage title="This plant didn't load" body="Go back and open it again." />
      </Screen>
    );
  }

  if (state.status === 'notFound') {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Plant' }} />
        <StateMessage
          title="This plant is gone"
          body="It may have been removed."
          action={<Button label="Back to plants" onPress={() => router.back()} />}
        />
      </Screen>
    );
  }

  const { plant, careProfile, photos } = state.detail;
  const primaryUri = photos.find((p) => p.isPrimary)?.fileUri ?? photos[0]?.fileUri ?? null;

  return (
    <>
      <Stack.Screen
        options={{
          title: plant.displayName,
          headerRight: () => (
            <Link href={`/plant/${plant.id}/edit`} accessibilityLabel="Edit plant">
              <AppText variant="bodyStrong" tone="brand">
                Edit
              </AppText>
            </Link>
          ),
        }}
      />
      <Screen scroll>
        <View style={styles.body}>
          {primaryUri ? (
            <Image
              source={{ uri: primaryUri }}
              style={styles.hero}
              contentFit="cover"
              transition={150}
            />
          ) : null}

          <View style={styles.header}>
            <AppText variant="title">{plant.displayName}</AppText>
            {plant.room ? (
              <AppText variant="body" tone="muted">
                {plant.room}
              </AppText>
            ) : null}
          </View>

          <CareProfile careProfile={careProfile} />

          <Button
            label="Remove plant"
            variant="danger"
            onPress={confirmDelete}
            style={styles.remove}
          />
        </View>
      </Screen>
    </>
  );
}

function CareProfile({ careProfile }: { careProfile: PlantDetail['careProfile'] }) {
  if (!careProfile) {
    return (
      <AppText variant="body" tone="muted">
        No care details yet. Tap Edit to add them.
      </AppText>
    );
  }

  const rows: { label: string; value: string | null }[] = [
    { label: 'Common name', value: careProfile.commonName },
    { label: 'Botanical name', value: careProfile.botanicalName },
    { label: 'Family', value: careProfile.family },
    { label: 'Light', value: careProfile.light },
    {
      label: 'Water every',
      value:
        careProfile.waterFrequencyDays != null ? `${careProfile.waterFrequencyDays} days` : null,
    },
    { label: 'Water amount', value: careProfile.waterAmount },
    { label: 'Soil', value: careProfile.soil },
    { label: 'Tips', value: careProfile.tips },
    { label: 'Background', value: careProfile.background },
  ];
  const filled = rows.filter((row) => row.value);

  if (filled.length === 0) {
    return (
      <AppText variant="body" tone="muted">
        No care details yet. Tap Edit to add them.
      </AppText>
    );
  }

  return (
    <View style={styles.care}>
      {filled.map((row) => (
        <View key={row.label} style={styles.careRow}>
          <AppText variant="label" tone="faint">
            {row.label.toUpperCase()}
          </AppText>
          <AppText variant="body">{row.value}</AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  body: {
    gap: space.xl,
  },
  hero: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: radius.lg,
    backgroundColor: color.surfaceSunken,
  },
  header: {
    gap: space.xs,
  },
  care: {
    gap: space.lg,
  },
  careRow: {
    gap: space.xs,
  },
  remove: {
    marginTop: space.sm,
  },
});
