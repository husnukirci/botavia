/**
 * "Plants due today" home-screen widget target (ADR-010, ADR-015).
 *
 * Colors live programmatically in index.swift (mirroring
 * src/theme/tokens.ts) — colorsets declared here go into an asset catalog
 * that does not reliably compile for the extension target, which renders
 * the widget blank.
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
};
