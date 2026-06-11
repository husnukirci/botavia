/**
 * A calm prompt to enable watering reminders. Hides itself once permission is
 * granted; if the OS won't prompt again, it points the user to Settings rather
 * than offering a button that does nothing (the graceful denied state).
 */
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import {
  getNotificationPermissionState,
  requestNotificationPermission,
  rescheduleAll,
} from '@/scheduling/notifications';
import { color, radius, space } from '@/theme/tokens';

type State = 'loading' | 'granted' | 'can-ask' | 'blocked';

export function NotificationBanner() {
  const [state, setState] = useState<State>('loading');

  useEffect(() => {
    getNotificationPermissionState().then(({ granted, canAskAgain }) =>
      setState(granted ? 'granted' : canAskAgain ? 'can-ask' : 'blocked'),
    );
  }, []);

  if (state === 'loading' || state === 'granted') return null;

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
    <View style={styles.banner}>
      <AppText variant="bodyStrong">Watering reminders</AppText>
      {state === 'blocked' ? (
        <AppText variant="bodySmall" tone="muted">
          Reminders are off. Turn on notifications for Botavia in Settings to get them.
        </AppText>
      ) : (
        <>
          <AppText variant="bodySmall" tone="muted">
            Get a nudge when a plant is due for water.
          </AppText>
          <Button label="Turn on reminders" onPress={enable} style={styles.button} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    gap: space.xs,
    padding: space.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: color.border,
    backgroundColor: color.surface,
    marginBottom: space.lg,
  },
  button: {
    marginTop: space.sm,
  },
});
