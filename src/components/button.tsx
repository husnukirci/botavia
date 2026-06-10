import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { AppText } from '@/components/app-text';
import { color, radius, space } from '@/theme/tokens';

type Variant = 'primary' | 'secondary' | 'danger';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: Variant;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** A tappable control. The label says what it does (CLAUDE.md §6). */
export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  style,
}: ButtonProps) {
  const isFilled = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        isFilled ? styles.primary : styles.outline,
        variant === 'danger' && styles.dangerOutline,
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      <AppText
        variant="bodyStrong"
        tone={isFilled ? 'onBrand' : variant === 'danger' ? 'default' : 'brand'}
        style={variant === 'danger' ? styles.dangerLabel : undefined}
      >
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: {
    backgroundColor: color.brand,
  },
  outline: {
    backgroundColor: color.surface,
    borderWidth: 1,
    borderColor: color.border,
  },
  dangerOutline: {
    borderColor: color.overdue,
  },
  dangerLabel: {
    color: color.overdue,
  },
  pressed: {
    opacity: 0.85,
  },
  disabled: {
    opacity: 0.4,
  },
});
