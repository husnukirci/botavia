import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { color, radius } from '@/theme/tokens';

interface PlantThumbProps {
  uri: string | null;
  /** Falls back to this initial when there's no photo. */
  name: string;
  size?: number;
}

/** A plant's primary photo, or a calm placeholder bearing its initial. */
export function PlantThumb({ uri, name, size = 56 }: PlantThumbProps) {
  const dimensions = { width: size, height: size, borderRadius: radius.md };
  if (uri) {
    return <Image source={{ uri }} style={dimensions} contentFit="cover" transition={150} />;
  }
  return (
    <View style={[dimensions, styles.placeholder]}>
      <AppText variant="heading" tone="onBrand">
        {name.trim().charAt(0).toUpperCase() || '·'}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  placeholder: {
    backgroundColor: color.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
