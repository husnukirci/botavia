/**
 * "Plants due today" home-screen widget target (ADR-010, ADR-015).
 *
 * Hex values mirror src/theme/tokens.ts (the config is plain CommonJS, so it
 * can't require the TS token module). Dark variants are provisional until the
 * app's dark theme lands — sync both when it does.
 *
 * The App Group entitlement is mirrored automatically from ios.entitlements
 * in app.json.
 *
 * @type {import('@bacons/apple-targets/app.plugin').Config}
 */
module.exports = {
  type: 'widget',
  name: 'BotaviaWidgets',
  displayName: 'Botavia',
  deploymentTarget: '17.0',
  entitlements: {
    // Same App Group as the app target (app.json ios.entitlements) — the
    // snapshot handoff depends on both sides sharing it.
    'com.apple.security.application-groups': ['group.com.botavia.app'],
  },
  colors: {
    // System conventions: widget background + tint.
    $widgetBackground: { color: '#F5F2EA', darkColor: '#20231F' }, // paper
    $accent: { color: '#B26A45', darkColor: '#C98B66' }, // clay

    // Semantic roles the widget views read, named after the token palette.
    ink: { color: '#2B312A', darkColor: '#ECEDE8' },
    inkMuted: { color: '#6E7268', darkColor: '#A9ACA1' },
    canopy: { color: '#3F6B4E', darkColor: '#8FB596' },
    amber: { color: '#C18A3E', darkColor: '#D8A75F' }, // due today
    brick: { color: '#A24B3C', darkColor: '#C97A68' }, // overdue
    line: { color: '#E3DECF', darkColor: '#3A3E37' },
  },
};
