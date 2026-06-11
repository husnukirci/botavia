import { Stack, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { usePreferences } from '@/preferences/store';
import { color, space, typography } from '@/theme/tokens';

const POINTS = [
  {
    title: 'Snap a photo',
    body: 'Botavia identifies your plant and fills in a complete care profile.',
  },
  {
    title: 'Water on time',
    body: 'See what needs water today and get a gentle reminder when it does.',
  },
  {
    title: 'Yours, on your phone',
    body: 'No account, no cloud. Your collection lives on this device.',
  },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const completeOnboarding = usePreferences((s) => s.completeOnboarding);

  const start = async () => {
    await completeOnboarding();
    router.replace('/');
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView style={styles.screen}>
        <View style={styles.content}>
          <View style={styles.intro}>
            <AppText style={styles.wordmark}>Botavia</AppText>
            <AppText variant="heading" tone="muted">
              The way of plants.
            </AppText>
          </View>

          <View style={styles.points}>
            {POINTS.map((point) => (
              <View key={point.title} style={styles.point}>
                <AppText variant="bodyStrong">{point.title}</AppText>
                <AppText variant="body" tone="muted">
                  {point.body}
                </AppText>
              </View>
            ))}
          </View>
        </View>

        <Button label="Get started" onPress={start} />
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: color.background,
    paddingHorizontal: space.xl,
    paddingVertical: space.xxl,
    justifyContent: 'space-between',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    gap: space.xxxl,
  },
  intro: {
    gap: space.xs,
  },
  wordmark: {
    ...typography.display,
    color: color.brand,
  },
  points: {
    gap: space.xl,
  },
  point: {
    gap: space.xs,
  },
});
