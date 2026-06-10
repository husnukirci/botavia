// Metro config. Adds `.sql` to source extensions so Drizzle migration files can
// be imported as modules (paired with babel-plugin-inline-import).
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

config.resolver.sourceExts.push('sql');

module.exports = config;
