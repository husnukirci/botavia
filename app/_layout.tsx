import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { color } from '@/theme/tokens';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShadowVisible: false,
          headerStyle: { backgroundColor: color.background },
          headerTintColor: color.text,
          contentStyle: { backgroundColor: color.background },
        }}
      >
        <Stack.Screen name="index" options={{ title: 'Botavia' }} />
      </Stack>
    </>
  );
}
