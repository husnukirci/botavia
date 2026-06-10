import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { color, space } from '@/theme/tokens';

interface ScreenProps {
  children: ReactNode;
  /** Wrap content in a scroll view (for forms and long content). */
  scroll?: boolean;
}

/** A screen surface: the app background and consistent edge padding. */
export function Screen({ children, scroll = false }: ScreenProps) {
  if (scroll) {
    return (
      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
    );
  }
  return <View style={[styles.screen, styles.content]}>{children}</View>;
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: color.background,
  },
  content: {
    paddingHorizontal: space.xl,
    paddingTop: space.lg,
    paddingBottom: space.xxl,
  },
});
