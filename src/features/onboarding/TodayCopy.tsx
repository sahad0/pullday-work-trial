import { useMemo } from 'react';
import { StyleSheet, View, type LayoutRectangle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';

import type { ServerMe } from '@/api/types';
import { TabBarPicture } from '@/components/TabBar';
import { LandingProvider } from '@/features/daily/landing';
import { TodayLoading } from '@/features/daily/TodayLoading';

type Props = {
  shown: SharedValue<number>;
  me: ServerMe;
  onLayout: () => void;
  onArtLayout: (art: LayoutRectangle) => void;
};

// The first picture of Today, on top of the sign-in screen. It fades in where the flight ends, so opening
// the real Today screen changes nothing that you can see. It also tells where the cards must fly to.
export function TodayCopy({ shown, me, onLayout, onArtLayout }: Props) {
  const bones = useSharedValue(0);
  const landing = useMemo(() => ({ landed: true, bones, isAfterSoft: false }), [bones]);
  const style = useAnimatedStyle(() => ({ opacity: shown.value }));

  return (
    <Animated.View
      onLayout={onLayout}
      needsOffscreenAlphaCompositing // Fades as one flat picture. Otherwise the title gets pale for a moment.
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, style]}
    >
      <LandingProvider value={landing}>
        <View style={{ flex: 1 }}>
          <TodayLoading me={me} onArtLayout={(event) => onArtLayout(event.nativeEvent.layout)} />
        </View>
      </LandingProvider>
      <TabBarPicture />
    </Animated.View>
  );
}
