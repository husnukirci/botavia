/**
 * Botavia design tokens — the single source of every color, space, radius, and
 * type style in the app (CLAUDE.md §3). Components never hard-code a hex value
 * or a magic number; they read from here.
 *
 * Direction: a field journal, not a dashboard. Warm paper grounds, ink-toned
 * text, muted leaf greens, and one earthy clay accent. Calm, botanical,
 * generous whitespace. In the dark the journal reads by lamplight: deep
 * green-charcoal grounds, the same hues lifted to stay legible.
 *
 * Custom fonts (a humanist serif for headings) are a Phase 4 polish item; for
 * now the type scale rides the platform system font.
 */
import { DynamicColorIOS, Platform, type ColorValue } from 'react-native';

// The widget mirrors these values in targets/widget/index.swift — keep in sync.

/** Light appearance — semantic roles as raw hex. */
export const lightColor = {
  background: '#F5F2EA', // paper
  surface: '#FCFAF4', // paper, raised
  surfaceSunken: '#EFEBDF',

  text: '#2B312A', // green-tinged ink
  textMuted: '#6E7268',
  textFaint: '#9A9C90',
  textOnBrand: '#FFFFFF',
  textOnAccent: '#FFFFFF',

  border: '#E3DECF',

  brand: '#3F6B4E', // canopy green
  brandMuted: '#6E9277',
  brandSoft: '#8FB596',

  accent: '#B26A45', // warm clay
  accentMuted: '#D8B49E',

  // Status, mapped to the watering domain.
  due: '#C18A3E', // amber
  overdue: '#A24B3C', // brick
  watered: '#4E7C59', // leaf
  info: '#3F6B4E',
} as const;

/** Dark appearance — the same roles by lamplight. */
export const darkColor = {
  background: '#20231F',
  surface: '#2A2E28',
  surfaceSunken: '#181B17',

  text: '#ECEDE8',
  textMuted: '#A9ACA1',
  textFaint: '#7E8177',
  textOnBrand: '#1C1F1B', // brand lightens in the dark, so its text darkens
  textOnAccent: '#1C1F1B',

  border: '#3A3E37',

  brand: '#8FB596',
  brandMuted: '#6E9277',
  brandSoft: '#4E6B57',

  accent: '#C98B66',
  accentMuted: '#8A5D43',

  due: '#D8A75F',
  overdue: '#C97A68',
  watered: '#7FA98B',
  info: '#8FB596',
} as const;

export type ColorToken = keyof typeof lightColor;

/**
 * Semantic color roles, adaptive. On iOS each role is a `DynamicColorIOS`
 * pair the OS resolves live, so static `StyleSheet.create` styles follow
 * appearance changes with no re-render plumbing. Elsewhere (Android lands in
 * Phase 6, Jest) the light palette applies.
 */
export const color: Record<ColorToken, ColorValue> =
  Platform.OS === 'ios'
    ? (Object.fromEntries(
        (Object.keys(lightColor) as ColorToken[]).map((role) => [
          role,
          DynamicColorIOS({ light: lightColor[role], dark: darkColor[role] }),
        ]),
      ) as Record<ColorToken, ColorValue>)
    : lightColor;

/** 4-point spacing scale. Generous by default — whitespace is part of the calm. */
export const space = {
  none: 0,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
  huge: 64,
} as const;

/** Corner radii. Soft, never sharp. */
export const radius = {
  none: 0,
  sm: 6,
  md: 10,
  lg: 16,
  pill: 999,
} as const;

/** Font weights, named so intent is legible at the call site. */
export const fontWeight = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
} as const;

/**
 * Type scale. Each style bundles size, line height, weight, and any letter
 * spacing so a screen applies one named style rather than three loose numbers.
 */
export const typography = {
  display: { fontSize: 32, lineHeight: 40, fontWeight: fontWeight.bold, letterSpacing: -0.4 },
  title: { fontSize: 24, lineHeight: 32, fontWeight: fontWeight.bold, letterSpacing: -0.2 },
  heading: { fontSize: 20, lineHeight: 28, fontWeight: fontWeight.semibold, letterSpacing: 0 },
  body: { fontSize: 16, lineHeight: 24, fontWeight: fontWeight.regular, letterSpacing: 0 },
  bodyStrong: { fontSize: 16, lineHeight: 24, fontWeight: fontWeight.semibold, letterSpacing: 0 },
  bodySmall: { fontSize: 14, lineHeight: 20, fontWeight: fontWeight.regular, letterSpacing: 0 },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: fontWeight.regular, letterSpacing: 0 },
  label: { fontSize: 12, lineHeight: 16, fontWeight: fontWeight.medium, letterSpacing: 0.4 },
} as const;

/** The whole token set, also exported as one object for convenience. */
export const tokens = { color, space, radius, fontWeight, typography } as const;

export type SpaceToken = keyof typeof space;
export type RadiusToken = keyof typeof radius;
export type TypographyToken = keyof typeof typography;
