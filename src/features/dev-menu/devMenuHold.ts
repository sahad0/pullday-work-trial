import { router } from 'expo-router';
import { Keyboard } from 'react-native';

const openDevMenu = () => {
  Keyboard.dismiss();
  router.navigate('/dev-menu');
};

// For a Pressable on the logo: holding it for 2 seconds opens the developer menu. It shows nothing, and a
// screen reader does not find it. Testers with a computer use the link pullday-test://dev-menu.
export const devMenuHold = {
  onLongPress: openDevMenu,
  delayLongPress: 2000,
  accessible: false,
  focusable: false,
};
