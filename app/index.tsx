import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { color, space, typography } from '@/theme/tokens';

export default function HomeScreen() {
  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <View style={styles.content}>
        <Text style={styles.tagline}>Botavia</Text>
        <Text style={styles.subtitle}>The way of plants.</Text>
        <Text style={styles.note}>
          Your collection lives here. Soon you&apos;ll add your first plant.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: color.background,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: space.xl,
    gap: space.sm,
  },
  tagline: {
    ...typography.display,
    color: color.brand,
  },
  subtitle: {
    ...typography.heading,
    color: color.text,
  },
  note: {
    ...typography.body,
    color: color.textMuted,
    marginTop: space.md,
  },
});
