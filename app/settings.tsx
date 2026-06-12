import Constants from 'expo-constants';
import { Stack, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { usePreferences } from '@/preferences/store';
import {
  getNotificationPermissionState,
  requestNotificationPermission,
  rescheduleAll,
} from '@/scheduling/notifications';
import { color, radius, space } from '@/theme/tokens';

type ReminderState = 'loading' | 'granted' | 'can-ask' | 'blocked';

function RemindersSetting() {
  const [state, setState] = useState<ReminderState>('loading');

  useEffect(() => {
    getNotificationPermissionState().then(({ granted, canAskAgain }) =>
      setState(granted ? 'granted' : canAskAgain ? 'can-ask' : 'blocked'),
    );
  }, []);

  const enable = async () => {
    const granted = await requestNotificationPermission();
    if (granted) {
      setState('granted');
      void rescheduleAll();
    } else {
      setState('blocked');
    }
  };

  return (
    <View style={styles.card}>
      <AppText variant="label" tone="faint">
        REMINDERS
      </AppText>
      {state === 'granted' ? (
        <AppText variant="body" tone="muted">
          Watering reminders are on.
        </AppText>
      ) : state === 'blocked' ? (
        <AppText variant="body" tone="muted">
          Reminders are off. Turn on notifications for Botavia in your device Settings.
        </AppText>
      ) : state === 'can-ask' ? (
        <>
          <AppText variant="body" tone="muted">
            Get a nudge when a plant is due for water.
          </AppText>
          <Button label="Turn on reminders" onPress={enable} style={styles.button} />
        </>
      ) : null}
    </View>
  );
}

export default function SettingsScreen() {
  const router = useRouter();
  const resetOnboarding = usePreferences((s) => s.resetOnboarding);
  const version = Constants.expoConfig?.version ?? '0.0.0';

  const replayWelcome = async () => {
    await resetOnboarding();
    router.replace('/onboarding');
  };

  return (
    <>
      <Stack.Screen options={{ title: 'Settings' }} />
      <Screen scroll>
        <View style={styles.body}>
          <RemindersSetting />

          <View style={styles.card}>
            <AppText variant="label" tone="faint">
              ABOUT
            </AppText>
            <AppText variant="bodyStrong">Botavia — the way of plants.</AppText>
            <AppText variant="body" tone="muted">
              Your plants live on this device. No account, no cloud.
            </AppText>
            <AppText variant="caption" tone="faint">
              Version {version}
            </AppText>
          </View>

          <Button label="Replay welcome" variant="secondary" onPress={replayWelcome} />
        </View>
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  body: {
    gap: space.lg,
  },
  card: {
    gap: space.xs,
    padding: space.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: color.border,
    backgroundColor: color.surface,
  },
  button: {
    marginTop: space.sm,
  },
});
