import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackButton } from '@/components/BackButton';
import { spacing, useTheme } from '@/theme';

import type { CardFlight } from './useCardFlight';

type Props = { id: string; flight: CardFlight; problem: ReactNode; children: ReactNode };

// The page that fades in above the binder, the back button, and an error in place
// of the card.
export function CardPage({ id, flight, problem, children }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    // Without needsOffscreenAlphaCompositing each part fades alone, and the binder shines through the card.
    <Animated.View
      testID={`card-details-${id}`}
      needsOffscreenAlphaCompositing
      style={[{ flex: 1, paddingTop: insets.top }, flight.pageStyle]}
    >
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: theme.background },
          flight.backgroundStyle,
        ]}
      />
      {/* The highest layer, so nothing that is decoration covers the button. */}
      <Animated.View
        style={[
          { zIndex: 2, alignSelf: 'flex-start', marginLeft: spacing.xl },
          flight.backgroundStyle,
        ]}
      >
        <BackButton testID="card-back" onPress={flight.close} />
      </Animated.View>
      {problem ? (
        <View style={{ flex: 1, paddingHorizontal: spacing.xl, paddingBottom: insets.bottom }}>
          {problem}
        </View>
      ) : (
        children
      )}
    </Animated.View>
  );
}
