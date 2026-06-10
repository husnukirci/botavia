/**
 * Presentational view for an identification outcome's result phase. Pure props,
 * no DB or provider imports, so the flow's branches (apply / edit / reject /
 * degraded paths) are testable with React Native Testing Library (CLAUDE.md §4
 * Tier 2). The screen wires it to the database and navigation.
 */
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { StateMessage } from '@/components/state-message';
import type { Candidate, CareProfile } from '@/identification/schema';
import type { IdentificationOutcome } from '@/identification/types';
import { color, radius, space } from '@/theme/tokens';

const confidenceLabel: Record<Candidate['confidence'], string> = {
  high: 'High confidence',
  medium: 'Worth a look',
  low: 'A guess',
};

export interface SuggestionViewProps {
  outcome: IdentificationOutcome;
  photoUri: string | null;
  selected: number;
  onSelect: (index: number) => void;
  onApply: () => void;
  onApplyAndEdit: () => void;
  onManual: () => void;
  onRetry: () => void;
  onTryAnother: () => void;
}

export function SuggestionView(props: SuggestionViewProps) {
  const { outcome, photoUri } = props;

  if (outcome.status === 'not_plant') {
    return (
      <StateMessage
        title="That doesn't look like a plant"
        body="Try another photo, or enter the plant's details yourself."
        action={
          <View style={styles.actions}>
            <Button label="Try another photo" variant="secondary" onPress={props.onTryAnother} />
            <Button label="Enter manually" onPress={props.onManual} />
          </View>
        }
      />
    );
  }

  if (outcome.status === 'rate_limited') {
    return (
      <StateMessage
        title="That's all the identifications for today"
        body="The daily limit keeps things free. Add this plant by hand and try identifying again tomorrow."
        action={<Button label="Enter manually" onPress={props.onManual} />}
      />
    );
  }

  if (outcome.status === 'offline') {
    return (
      <StateMessage
        title="You're offline"
        body="Identifying needs a connection. Add the plant by hand now, or try again when you're back online."
        action={
          <View style={styles.actions}>
            <Button label="Try again" variant="secondary" onPress={props.onRetry} />
            <Button label="Enter manually" onPress={props.onManual} />
          </View>
        }
      />
    );
  }

  if (outcome.status === 'error') {
    return (
      <StateMessage
        title="Identifying didn't work this time"
        body="You can try again, or add the plant's details yourself."
        action={
          <View style={styles.actions}>
            <Button label="Try again" variant="secondary" onPress={props.onRetry} />
            <Button label="Enter manually" onPress={props.onManual} />
          </View>
        }
      />
    );
  }

  // 'canceled' never reaches the result phase, but narrow it out for the type.
  if (outcome.status !== 'identified') return null;

  const unsure = outcome.candidates[0]?.confidence === 'low';

  return (
    <View style={styles.section}>
      {photoUri ? (
        <Image source={{ uri: photoUri }} style={styles.hero} contentFit="cover" />
      ) : null}

      <View style={styles.headerText}>
        <AppText variant="heading">{unsure ? 'Our best guesses' : 'We think this is…'}</AppText>
        <AppText variant="bodySmall" tone="muted">
          {unsure
            ? "We're not confident — pick the closest match or enter it yourself."
            : 'Pick the closest match, then apply or edit the details.'}
        </AppText>
      </View>

      <View style={styles.candidates}>
        {outcome.candidates.map((candidate, index) => {
          const isSelected = index === props.selected;
          return (
            <Pressable
              key={`${candidate.commonName}-${index}`}
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected }}
              onPress={() => props.onSelect(index)}
              style={[styles.candidate, isSelected && styles.candidateSelected]}
            >
              <View style={styles.candidateText}>
                <AppText variant="bodyStrong">{candidate.commonName}</AppText>
                {candidate.botanicalName ? (
                  <AppText variant="bodySmall" tone="muted">
                    {candidate.botanicalName}
                  </AppText>
                ) : null}
              </View>
              <AppText variant="caption" tone={candidate.confidence === 'high' ? 'brand' : 'faint'}>
                {confidenceLabel[candidate.confidence]}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      {outcome.careProfile ? <CarePreview careProfile={outcome.careProfile} /> : null}

      <View style={styles.actions}>
        <Button label="Apply" onPress={props.onApply} />
        <Button label="Apply & edit" variant="secondary" onPress={props.onApplyAndEdit} />
        <Button label="Not my plant" variant="secondary" onPress={props.onManual} />
      </View>
    </View>
  );
}

function CarePreview({ careProfile }: { careProfile: CareProfile }) {
  const rows: { label: string; value: string | null }[] = [
    { label: 'Light', value: careProfile.light },
    {
      label: 'Water every',
      value:
        careProfile.waterFrequencyDays != null ? `${careProfile.waterFrequencyDays} days` : null,
    },
    { label: 'Water amount', value: careProfile.waterAmount },
  ];
  const filled = rows.filter((r) => r.value);
  if (filled.length === 0) return null;

  return (
    <View style={styles.care}>
      {filled.map((row) => (
        <View key={row.label} style={styles.careRow}>
          <AppText variant="label" tone="faint">
            {row.label.toUpperCase()}
          </AppText>
          <AppText variant="body">{row.value}</AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.lg },
  hero: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: radius.lg,
    backgroundColor: color.surfaceSunken,
  },
  headerText: { gap: space.xs },
  candidates: { gap: space.sm },
  candidate: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.border,
    backgroundColor: color.surface,
  },
  candidateSelected: { borderColor: color.brand, backgroundColor: color.surfaceSunken },
  candidateText: { flex: 1, gap: space.xs },
  care: { gap: space.lg },
  careRow: { gap: space.xs },
  actions: { gap: space.md },
});
