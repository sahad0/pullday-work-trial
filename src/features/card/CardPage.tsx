import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { BackButton } from '@/components/BackButton';
import { spacing, useTheme } from '@/theme';

import type { CardFlight } from './useCardFlight';
import type { PageScroll } from './usePageScroll';

type Props = {
  id: string;
  name: string;
  flight: CardFlight;
  scroll: PageScroll;
  problem: ReactNode;
  children: ReactNode;
};

// The page that fades in above the binder, the bar with the back button, and an error in place
// of the card.
export function CardPage({ id, name, flight, scroll, problem, children }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { ref, onScroll, isPastName } = scroll;

  return (
    // Without needsOffscreenAlphaCompositing each part fades alone, and the binder shines through the card.
    <Animated.View
      testID={`card-details-${id}`}
      needsOffscreenAlphaCompositing
      style={[{ flex: 1 }, flight.pageStyle]}
    >
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: theme.background },
          flight.backgroundStyle,
        ]}
      />
      {problem ? (
        <View
          style={{
            flex: 1,
            paddingTop: insets.top,
            paddingHorizontal: spacing.xl,
            paddingBottom: insets.bottom,
          }}
        >
          {problem}
        </View>
      ) : (
        <ScrollView
          ref={ref}
          testID="card-scroll"
          onScroll={onScroll}
          scrollEventThrottle={16}
          scrollEnabled={!flight.inFlight}
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      )}
      {/* The highest layer. It is see-through until the giant name has scrolled away. */}
      <Animated.View
        pointerEvents="box-none"
        style={[
          styles.bar,
          {
            paddingTop: insets.top,
            paddingHorizontal: spacing.xl,
            gap: spacing.md,
            backgroundColor: isPastName ? theme.background : undefined,
          },
          flight.backgroundStyle,
        ]}
      >
        <BackButton testID="card-back" onPress={flight.close} />
        {isPastName ? (
          <AppText variant="heading" weight="extraBold" numberOfLines={1} style={{ flex: 1 }}>
            {name.toLowerCase()}
          </AppText>
        ) : null}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 8,
  },
});
