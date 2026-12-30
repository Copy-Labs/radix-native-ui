// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', '.expo/*'],
  },
  {
    rules: {
      // HTML entity escaping is not applicable to React Native <Text> JSX
      'react/no-unescaped-entities': 'off',
    },
  },
]);
