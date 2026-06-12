import { Text, type ColorValue, type TextProps } from 'react-native';

import { color, typography } from '@/theme/tokens';

type Variant = keyof typeof typography;
type Tone = 'default' | 'muted' | 'faint' | 'brand' | 'accent' | 'onBrand';

const toneColor: Record<Tone, ColorValue> = {
  default: color.text,
  muted: color.textMuted,
  faint: color.textFaint,
  brand: color.brand,
  accent: color.accent,
  onBrand: color.textOnBrand,
};

interface AppTextProps extends TextProps {
  variant?: Variant;
  tone?: Tone;
}

/** Typographic text. Every size/weight/color comes from tokens (CLAUDE.md §3). */
export function AppText({ variant = 'body', tone = 'default', style, ...rest }: AppTextProps) {
  return <Text style={[typography[variant], { color: toneColor[tone] }, style]} {...rest} />;
}
