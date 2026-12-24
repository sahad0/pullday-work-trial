import { usePanGesture } from 'react-native-gesture-handler';
import { useReducedMotion } from 'react-native-reanimated';

import { useCardLean } from '@/components/useCardLean';

type TiltOptions = { enabled: boolean; width: number; height: number };

// Beat 4, holding the card. It leans to the finger from the first touch.
export function useCardTilt({ enabled, width, height }: TiltOptions) {
  const still = useReducedMotion();
  const { leanTo, level, lean, tiltStyle } = useCardLean({ width, height });

  const gesture = usePanGesture({
    enabled: enabled && !still,
    minDistance: 1,
    onBegin: (event) => leanTo(event.x, event.y),
    onUpdate: (event) => leanTo(event.x, event.y),
    onFinalize: () => level(),
  });

  return { gesture, tiltStyle, lean };
}
