import { Link, Redirect, Stack, useRouter } from 'expo-router';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { PlantThumb } from '@/components/plant-thumb';
import { Screen } from '@/components/screen';
import { StateMessage } from '@/components/state-message';
import { usePlantList } from '@/plants/use-plants';
import { usePreferences } from '@/preferences/store';
import { NotificationBanner } from '@/scheduling/notification-banner';
import { markWatered, useDueToday } from '@/scheduling/use-watering';
import { WaterTodaySection } from '@/scheduling/water-today-section';
import { color, radius, space } from '@/theme/tokens';

export default function PlantListScreen() {
  const router = useRouter();
  const list = usePlantList();
  const due = useDueToday();
  const onboarded = usePreferences((s) => s.onboarded);

  // First run lands on onboarding (preferences are hydrated before any screen
  // renders, gated in the root layout).
  if (!onboarded) {
    return <Redirect href="/onboarding" />;
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Your plants',
          headerLeft: () => (
            <Link href="/settings" accessibilityLabel="Settings">
              <AppText variant="bodyStrong" tone="brand">
                Settings
              </AppText>
            </Link>
          ),
          headerRight: () => (
            <Link href="/plant/identify" accessibilityLabel="Add plant">
              <AppText variant="bodyStrong" tone="brand">
                Add
              </AppText>
            </Link>
          ),
        }}
      />

      {list.status === 'error' ? (
        <Screen>
          <StateMessage
            title="Your collection didn't load"
            body="Something went wrong reading your plants. Reopen the app to try again."
          />
        </Screen>
      ) : list.status === 'empty' ? (
        <Screen>
          <StateMessage
            title="No plants yet"
            body="Add your first plant and its care will live here."
            action={<Button label="Add plant" onPress={() => router.push('/plant/identify')} />}
          />
        </Screen>
      ) : (
        <FlatList
          style={styles.list}
          contentContainerStyle={styles.listContent}
          data={list.items}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={
            <View>
              <NotificationBanner />
              <WaterTodaySection
                items={due}
                onWatered={markWatered}
                onOpen={(id) => router.push(`/plant/${id}`)}
              />
              {due.length > 0 ? (
                <AppText variant="heading" style={styles.collectionHeading}>
                  Collection
                </AppText>
              ) : null}
            </View>
          }
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push(`/plant/${item.id}`)}
              style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
            >
              <PlantThumb uri={item.primaryPhotoUri} name={item.displayName} />
              <View style={styles.cardText}>
                <AppText variant="bodyStrong">{item.displayName}</AppText>
                {item.room ? (
                  <AppText variant="bodySmall" tone="muted">
                    {item.room}
                  </AppText>
                ) : null}
              </View>
            </Pressable>
          )}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  list: {
    flex: 1,
    backgroundColor: color.background,
  },
  listContent: {
    padding: space.xl,
  },
  collectionHeading: {
    marginBottom: space.md,
  },
  separator: {
    height: space.md,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    backgroundColor: color.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: color.border,
  },
  cardPressed: {
    opacity: 0.85,
  },
  cardText: {
    flex: 1,
    gap: space.xs,
  },
});
