const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins');

// Android 14 and newer switch on a memory checker (GWP-ASan) in about 1% of app starts. On x86_64 emulators the
// checker itself crashes when Hermes compiles an animation on the main thread. The app's memory is not damaged.
// Not tested on arm64 phones.
// Remove this when it is fixed: https://github.com/software-mansion/react-native-reanimated/issues/10960
module.exports = (config) =>
  withAndroidManifest(config, (mod) => {
    AndroidConfig.Manifest.getMainApplicationOrThrow(mod.modResults).$['android:gwpAsanMode'] =
      'never';
    return mod;
  });
