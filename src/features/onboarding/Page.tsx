import { useMemo, type ReactNode } from 'react';
import { View, type ViewStyle } from 'react-native';
import { useSafeAreaFrame } from 'react-native-safe-area-context';

import { CARD_RATIO } from '@/components/BlankCard';
import type { CardBackVariant } from '@/components/CardBack';
import { ThickCard } from '@/components/ThickCard';

import { PAGE, type Pose } from './frames';

// Where the drawn page is on this screen: all of it is visible, in the middle.
// useSafeAreaFrame is the measured size of the app. The height of useWindowDimensions is sometimes without the
// system bars on Android, when the app starts, and it stays wrong. So the height always comes from the frame.
export function usePage() {
  const { width, height } = useSafeAreaFrame();
  const scale = Math.min(width / PAGE.width, height / PAGE.height);
  const left = (width - PAGE.width * scale) / 2;
  const top = (height - PAGE.height * scale) / 2;

  return useMemo(() => {
    // From a place on the screen to a place on the page.
    const toPage = ({ x, y, size, ...rest }: Pose): Pose => ({
      ...rest,
      x: (x - left) / scale,
      y: (y - top) / scale,
      size: size / scale,
    });
    return { scale, left, top, toPage };
  }, [scale, left, top]);
}

// Everything inside uses places on the page of the drawing, and is then scaled to the screen.
// With `from` only the lower part of the page is there, and places are counted from that line.
export function Page({ children, from = 0 }: { children: ReactNode; from?: number }) {
  const { scale, left, top } = usePage();

  return (
    <View
      pointerEvents="box-none"
      style={{
        width: PAGE.width,
        height: PAGE.height - from,
        position: 'absolute',
        left,
        top: top + from * scale,
        transformOrigin: 'top left',
        transform: [{ scale }],
      }}
    >
      {children}
    </View>
  );
}

// A view with its middle at x, y.
export const middleAt = (
  x: number,
  y: number,
  width: number,
  height: number,
  rotate = 0,
): ViewStyle => ({
  position: 'absolute',
  left: x - width / 2,
  top: y - height / 2,
  width,
  height,
  transform: [{ rotate: `${rotate}deg` }],
});

// A card that lies still, face down.
export function StillCard({ x, y, size, rotate, back }: Pose & { back: CardBackVariant }) {
  return (
    <View pointerEvents="none" style={middleAt(x, y, size, size / CARD_RATIO, rotate)}>
      <ThickCard width={size} back={back} />
    </View>
  );
}
