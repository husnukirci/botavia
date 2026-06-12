import { Image } from 'expo-image';
import { Stack, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { db } from '@/db/client';
import { addPhoto, createPlant } from '@/db/queries/plants';
import { hapticSuccess } from '@/lib/haptics';
import { getIdentificationProvider } from '@/identification/provider';
import type { Candidate } from '@/identification/schema';
import { SuggestionView } from '@/identification/suggestion-view';
import { identificationToFormSeed, identificationToPlantInput } from '@/identification/to-plant';
import type { IdentificationOutcome } from '@/identification/types';
import { PhotoPicker } from '@/plants/photo-picker';
import { usePlantDraftStore } from '@/stores/plant-draft';
import { color, radius, space } from '@/theme/tokens';

type Phase = 'choose' | 'analyzing' | 'result';

export default function IdentifyScreen() {
  const router = useRouter();
  const setDraft = usePlantDraftStore((s) => s.setDraft);

  const [phase, setPhase] = useState<Phase>('choose');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<IdentificationOutcome | null>(null);
  const [selected, setSelected] = useState(0);
  const abortRef = useRef<AbortController | null>(null);

  const analyze = useCallback(async (uri: string) => {
    setPhotoUri(uri);
    setOutcome(null);
    setSelected(0);
    setPhase('analyzing');

    const controller = new AbortController();
    abortRef.current = controller;
    const result = await getIdentificationProvider().identify({
      imageUri: uri,
      signal: controller.signal,
    });

    if (controller.signal.aborted || result.status === 'canceled') {
      setPhase('choose');
      return;
    }
    setOutcome(result);
    setPhase('result');
  }, []);

  const cancel = () => {
    abortRef.current?.abort();
    setPhase('choose');
  };

  const candidateFor = (
    result: Extract<IdentificationOutcome, { status: 'identified' }>,
  ): Candidate => result.candidates[selected] ?? result.candidates[0]!;

  const apply = () => {
    if (outcome?.status !== 'identified' || !photoUri) return;
    const id = createPlant(
      db,
      identificationToPlantInput(candidateFor(outcome), outcome.careProfile),
    );
    addPhoto(db, { plantId: id, fileUri: photoUri, makePrimary: true });
    hapticSuccess();
    router.replace(`/plant/${id}`);
  };

  const applyAndEdit = () => {
    if (outcome?.status !== 'identified' || !photoUri) return;
    setDraft({
      photoUri,
      seed: identificationToFormSeed(candidateFor(outcome), outcome.careProfile),
    });
    router.replace('/plant/new');
  };

  // Every non-success path keeps the photo and lands in manual entry (invariant #4).
  const toManual = () => {
    setDraft({ photoUri, seed: null });
    router.replace('/plant/new');
  };

  return (
    <>
      <Stack.Screen options={{ title: 'Identify a plant', presentation: 'modal' }} />
      <Screen scroll>
        {phase === 'choose' ? (
          <View style={styles.section}>
            <AppText variant="body" tone="muted">
              Take or choose a photo and Botavia will suggest what it is.
            </AppText>
            <PhotoPicker uri={photoUri} onChange={analyze} />
            <Button
              label="Enter manually instead"
              variant="secondary"
              onPress={() => router.replace('/plant/new')}
            />
          </View>
        ) : null}

        {phase === 'analyzing' ? (
          <View style={styles.section}>
            {photoUri ? (
              <Image source={{ uri: photoUri }} style={styles.hero} contentFit="cover" />
            ) : null}
            <View style={styles.analyzing}>
              <ActivityIndicator color={color.brand} />
              <AppText variant="body" tone="muted">
                Identifying your plant…
              </AppText>
            </View>
            <Button label="Cancel" variant="secondary" onPress={cancel} />
          </View>
        ) : null}

        {phase === 'result' && outcome ? (
          <SuggestionView
            outcome={outcome}
            photoUri={photoUri}
            selected={selected}
            onSelect={setSelected}
            onApply={apply}
            onApplyAndEdit={applyAndEdit}
            onManual={toManual}
            onRetry={() => photoUri && analyze(photoUri)}
            onTryAnother={() => setPhase('choose')}
          />
        ) : null}
      </Screen>
    </>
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
  analyzing: { alignItems: 'center', gap: space.sm, paddingVertical: space.xl },
});
