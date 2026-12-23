import { Easing } from 'react-native-reanimated';

// Fast at the start, soft at the end. For things that enter or answer a touch.
export const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
