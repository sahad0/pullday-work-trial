import { Keyboard } from 'react-native';

import { openDevMenu } from './openDevMenu';

// For a Pressable on the big word "pullday" of sign-in: holding it for 2 seconds opens the developer menu, so
// a signed-out tester can still change the server. It shows nothing, and a screen reader does not find it.
export const devMenuHold = {
  onPress: () => Keyboard.dismiss(), // Like the rest of the background.
  onLongPress: () => {
    Keyboard.dismiss();
    openDevMenu();
  },
  delayLongPress: 2000,
  accessible: false,
  focusable: false,
};
