/**
 * Botavia design tokens — the single source of every color, space, radius, and
 * type style in the app (CLAUDE.md §3). Components never hard-code a hex value
 * or a magic number; they read from here.
 *
 * Direction: a field journal, not a dashboard. Warm paper grounds, ink-toned
 * text, muted leaf greens, and one earthy clay accent. Calm, botanical,
 * generous whitespace.
 *
 * Custom fonts (a humanist serif for headings) are a Phase 4 polish item; for
 * now the type scale rides the platform system font.
 */

/** Raw palette. Reach for `color` (semantic roles) in components, not this. */
const palette = {
  // Paper — warm off-white backgrounds, like aged journal stock.
  paper: '#F5F2EA',
  paperRaised: '#FCFAF4',
  paperSunken: '#EFEBDF',

  // Ink — green-tinged charcoals for text.
  ink: '#2B312A',
  inkMuted: '#6E7268',
  inkFaint: '#9A9C90',

  // Hairlines and dividers.
  line: '#E3DECF',

  // Canopy — the botanical greens that carry the brand.
  canopy: '#3F6B4E',
  canopyMuted: '#6E9277',
  sprout: '#8FB596',

  // Clay — a single warm earthy accent for primary actions and highlights.
  clay: '#B26A45',
  clayMuted: '#D8B49E',

  // Status hues, kept muted to stay in the journal's voice.
  amber: '#C18A3E',
  brick: '#A24B3C',
  leaf: '#4E7C59',

  white: '#FFFFFF',
} as const;

/**
 * Semantic color roles. UI refers to intent ("text", "brand", "border"),
 * never to a raw hue, so a future dark theme is a swap here, not a rewrite.
 */
export const color = {
  background: palette.paper,
  surface: palette.paperRaised,
  surfaceSunken: palette.paperSunken,

  text: palette.ink,
  textMuted: palette.inkMuted,
  textFaint: palette.inkFaint,
  textOnBrand: palette.white,
  textOnAccent: palette.white,

  border: palette.line,

  brand: palette.canopy,
  brandMuted: palette.canopyMuted,
  brandSoft: palette.sprout,

  accent: palette.clay,
  accentMuted: palette.clayMuted,

  // Status, mapped to the watering domain.
  due: palette.amber,
  overdue: palette.brick,
  watered: palette.leaf,
  info: palette.canopy,
} as const;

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

export type ColorToken = keyof typeof color;
export type SpaceToken = keyof typeof space;
export type RadiusToken = keyof typeof radius;
export type TypographyToken = keyof typeof typography;
