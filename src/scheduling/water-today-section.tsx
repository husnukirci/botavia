/**
 * The home "water today" surface: plants that are due today or overdue, each
 * with a one-tap Watered action. Presentational — the screen supplies the data
 * and the handlers.
 */
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { PlantThumb } from '@/components/plant-thumb';
import type { DueTodayItem } from '@/scheduling/use-watering';
import { color, radius, space } from '@/theme/tokens';

interface WaterTodaySectionProps {
  items: DueTodayItem[];
  onWatered: (plantId: string) => void;
  onOpen: (plantId: string) => void;
}

export function WaterTodaySection({ items, onWatered, onOpen }: WaterTodaySectionProps) {
  if (items.length === 0) return null;

  return (
    <View style={styles.section}>
      <AppText variant="heading">Water today</AppText>
      {items.map((item) => (
        <View key={item.plantId} style={styles.card}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${item.displayName}, ${
              item.status === 'overdue' ? 'overdue' : 'due today'
            }`}
            accessibilityHint="Opens the plant"
            onPress={() => onOpen(item.plantId)}
            style={styles.left}
          >
            <PlantThumb uri={item.primaryPhotoUri} name={item.displayName} size={44} />
            <View style={styles.text}>
              <AppText variant="bodyStrong">{item.displayName}</AppText>
              <AppText variant="caption" tone={item.status === 'overdue' ? 'accent' : 'muted'}>
                {item.status === 'overdue' ? 'Overdue' : 'Due today'}
              </AppText>
            </View>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Mark ${item.displayName} watered`}
            hitSlop={8}
            onPress={() => onWatered(item.plantId)}
            style={({ pressed }) => [styles.watered, pressed && styles.pressed]}
          >
            <AppText variant="bodyStrong" tone="onBrand">
              Watered
            </AppText>
          </Pressable>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: space.sm,
    marginBottom: space.xl,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
    padding: space.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: color.border,
    backgroundColor: color.surface,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    flex: 1,
  },
  text: {
    flex: 1,
    gap: space.xs,
  },
  watered: {
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    borderRadius: radius.pill,
    backgroundColor: color.brand,
  },
  pressed: {
    opacity: 0.85,
  },
});
