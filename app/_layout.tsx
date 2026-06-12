import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import {
  ActivityIndicator,
  AppState,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from 'react-native';

import { db } from '@/db/client';
import { usePreferences } from '@/preferences/store';
import { rescheduleAll } from '@/scheduling/notifications';
import { refreshWidget } from '@/scheduling/widget-bridge';
import { color, darkColor, lightColor, space, typography } from '@/theme/tokens';

import migrations from '../drizzle/migrations';

export default function RootLayout() {
  // The native navigation header doesn't resolve DynamicColorIOS, so its
  // colors are picked in JS; useColorScheme re-renders this layout on change.
  const navColor = useColorScheme() === 'dark' ? darkColor : lightColor;
  const screenOptions = {
    headerShadowVisible: false,
    headerStyle: { backgroundColor: navColor.background },
    headerTintColor: navColor.text,
    headerTitleStyle: { color: navColor.text },
    contentStyle: { backgroundColor: navColor.background },
  } as const;

  // Apply pending migrations before any screen reads the database.
  const { success, error } = useMigrations(db, migrations);

  // Load persisted preferences (onboarding flag) once at startup.
  const hydrated = usePreferences((s) => s.hydrated);
  const hydrate = usePreferences((s) => s.hydrate);
  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  // Refresh watering reminders and the home-screen widget once the DB is ready
  // and on every app foreground (ADR-007 windowing: reminders are scheduled
  // ahead and rebuilt on resume).
  useEffect(() => {
    if (!success) return;
    void rescheduleAll();
    refreshWidget();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void rescheduleAll();
        refreshWidget();
      }
    });
    return () => subscription.remove();
  }, [success]);

  if (error) {
    return (
      <Centered>
        <Text style={styles.title}>Botavia can&apos;t open your collection</Text>
        <Text style={styles.body}>
          The plant database didn&apos;t finish setting up. Reopen the app to try again.
        </Text>
      </Centered>
    );
  }

  if (!success || !hydrated) {
    return (
      <Centered>
        <ActivityIndicator color={color.brand} />
        <Text style={styles.body}>Setting up your collection…</Text>
      </Centered>
    );
  }

  return (
    <>
      <StatusBar style="auto" />
      <Stack screenOptions={screenOptions} />
    </>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <>
      <StatusBar style="auto" />
      <View style={styles.centered}>{children}</View>
    </>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.md,
    padding: space.xl,
    backgroundColor: color.background,
  },
  title: {
    ...typography.heading,
    color: color.text,
    textAlign: 'center',
  },
  body: {
    ...typography.body,
    color: color.textMuted,
    textAlign: 'center',
  },
});
