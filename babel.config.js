module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    // Inline Drizzle's generated .sql migration files as module strings.
    plugins: [['inline-import', { extensions: ['.sql'] }]],
  };
};
