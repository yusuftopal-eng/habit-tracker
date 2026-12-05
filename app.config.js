// GitHub Pages serves the demo from /habit-tracker/; everywhere else the app lives at the root.
module.exports = ({ config }) => ({
  ...config,
  experiments: { ...config.experiments, baseUrl: process.env.EXPO_BASE_URL || '' },
});
