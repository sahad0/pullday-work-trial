// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    // Generated files, and what is not the app: the server and the performance script.
    ignores: ['.expo/*', 'android/*', 'ios/*', 'dist/*', 'backend/*', 'perf/*'],
  },
  {
    rules: {
      // The Expo preset only warns. Reanimated hooks are not listed here: its Babel plugin finds what a worklet uses.
      'react-hooks/exhaustive-deps': 'error',
      // It forbids `sharedValue.value = ...`, which is how Reanimated works. It is a rule for the React Compiler,
      // and this app does not use that.
      'react-hooks/immutability': 'off',
      // TypeScript already checks imports, and these two do not understand every package.
      'import/namespace': 'off',
      'import/no-named-as-default-member': 'off',
      // For HTML. In React Native an apostrophe in a text is only an apostrophe.
      'react/no-unescaped-entities': 'off',
    },
  },
]);
