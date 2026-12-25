const {
  AndroidConfig,
  CodeGenerator,
  withAndroidStyles,
  withMainActivity,
} = require('expo/config-plugins');

// Android 12 and newer: let Android remove the splash itself. expo-splash-screen always asks for a copy of the splash.
// Android could hide its own splash one frame before that copy was drawn, so the first screen showed and the splash
// came back. SDK 59 has an option for this. Then use it and remove this part: https://github.com/expo/expo/pull/55193
const withoutSplashCopy = (config) =>
  withMainActivity(config, (mod) => {
    // After super.onCreate, so expo-splash-screen has already set its listener, and Android only reads it after
    // onResume. The prebuild stops if this line is not found.
    mod.modResults.contents = CodeGenerator.mergeContents({
      src: mod.modResults.contents,
      tag: 'system-splash-exit',
      comment: '    //',
      anchor: /super\.onCreate\(null\)/,
      offset: 1,
      newSrc:
        '    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) splashScreen.clearOnExitAnimationListener()',
    }).contents;
    return mod;
  });

// While the splash goes away, Android takes the colour of the status bar icons from the splash theme. The default is
// white, which cannot be seen on cream. expo-splash-screen writes this theme new, so in app.json this plugin must
// stand before it (the last plugin runs first).
const withDarkStatusBarIcons = (config) =>
  withAndroidStyles(config, (mod) => {
    mod.modResults = AndroidConfig.Styles.assignStylesValue(mod.modResults, {
      add: true,
      parent: { name: 'Theme.App.SplashScreen', parent: 'Theme.SplashScreen' },
      name: 'android:windowLightStatusBar',
      value: 'true',
    });
    return mod;
  });

module.exports = (config) => withDarkStatusBarIcons(withoutSplashCopy(config));
