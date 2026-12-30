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
      // eslint-plugin-import's legacy Node resolver doesn't understand package.json
      // `exports` subpaths; TypeScript (`moduleResolution: "bundler"`) validates them strictly.
      'import/no-unresolved': ['error', { ignore: ['^radix-native-ui/'] }],
    },
  },
]);
