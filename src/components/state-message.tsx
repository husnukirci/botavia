import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { space } from '@/theme/tokens';

interface StateMessageProps {
  title: string;
  body?: string;
  /** An action (e.g. a Button) shown below the message. */
  action?: ReactNode;
}

/** A centered message for empty / error / not-found states, in product voice. */
export function StateMessage({ title, body, action }: StateMessageProps) {
  return (
    <View style={styles.container}>
      <AppText variant="heading" style={styles.centered}>
        {title}
      </AppText>
      {body ? (
        <AppText variant="body" tone="muted" style={styles.centered}>
          {body}
        </AppText>
      ) : null}
      {action ? <View style={styles.action}>{action}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
  },
  centered: {
    textAlign: 'center',
  },
  action: {
    marginTop: space.lg,
    alignSelf: 'stretch',
  },
});
