import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ApiError } from '@/api/errors';
import { IconButton } from '@/components/IconButton';
import { RARITY_EFFECTS } from '@/components/rarityEffects';
import { StateView } from '@/components/StateView';
import { cardColors, spacing, useTheme } from '@/theme';
import { scale } from '@/utils/scale';

import { CardHero } from './CardHero';
import { CardWords } from './CardWords';
import { RarityShape } from './RarityShape';
import { useCard } from './useCard';
import { useCardFlight } from './useCardFlight';
import { useCardTouch } from './useCardTouch';
import { usePosterLayout } from './usePosterLayout';

const SIDE = scale(20);
const ROTATION = -5; // degrees

const openBinder = () => router.dismissTo('/collection');
const goBack = () => (router.canGoBack() ? router.back() : openBinder());

// x, y and width: the picture of the tile that was tapped. Only the binder sends them.
type Params = { id: string; x?: string; y?: string; width?: string };

export default function CardScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const wordsWidth = useWindowDimensions().width - SIDE * 2;
  const { id, x, y, width } = useLocalSearchParams<Params>();
  const { card, largeUrl, owned, acquiredDay, request } = useCard(id);
  const colors = card && cardColors(card.rarity, owned !== false);

  // Only the special cards, and only when the user has one.
  const shines = Boolean(card && owned && RARITY_EFFECTS[card.rarity].special);

  const layout = usePosterLayout();
  const flight = useCardFlight({
    from: x === undefined ? undefined : { x: Number(x), y: Number(y), width: Number(width) },
    to: layout.card,
    rotation: card && owned !== false ? ROTATION : 0,
    leave: goBack,
  });
  const touch = useCardTouch({
    width: layout.card.width,
    ready: flight.landed && !flight.inFlight,
    shines,
  });

  let problem = null;
  if (request.isError && !card) {
    const notFound = request.error instanceof ApiError && request.error.status === 404;
    problem = notFound ? (
      <StateView
        title="Card not found."
        message="This card is not in the catalogue."
        action={{ label: 'Go to my binder', onPress: openBinder }}
      />
    ) : (
      <StateView
        title="This card didn't load."
        message="Check your internet and try again."
        action={{ label: 'Retry', onPress: () => request.refetch() }}
      />
    );
  }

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
          { backgroundColor: theme[colors ? colors.page : 'background'] },
          flight.backgroundStyle,
        ]}
      />
      {card && colors ? (
        <Animated.View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[{ position: 'absolute', left: layout.shape.left, top: layout.shape.top }, flight.shapeStyle]}
        >
          <Animated.View style={touch.shiftStyle}>
            <RarityShape rarity={card.rarity} size={layout.shape.size} face={colors.face} edge={colors.edge} />
          </Animated.View>
        </Animated.View>
      ) : null}

      {/* The highest layer, so nothing that is decoration covers the arrow. */}
      <Animated.View
        style={[{ zIndex: 2, alignSelf: 'flex-start', marginLeft: spacing.sm }, flight.backgroundStyle]}
      >
        <IconButton testID="card-back" icon="arrowLeft" accessibilityLabel="Go back" onPress={flight.close} />
      </Animated.View>

      {problem ? (
        <View style={{ flex: 1, paddingHorizontal: SIDE, paddingBottom: insets.bottom }}>{problem}</View>
      ) : (
        <>
          {/* Above the words, because the card flies over them. */}
          <View style={{ zIndex: 1, height: layout.stageHeight, alignItems: 'center', justifyContent: 'center' }}>
            <CardHero
              card={card}
              // Not during the flight, so nothing heavy loads while the card moves.
              largeUrl={flight.landed ? largeUrl : null}
              owned={owned}
              shines={shines}
              width={layout.card.width}
              touch={touch}
              flightStyle={flight.flightStyle}
              lightStyle={flight.lightStyle}
              veilStyle={flight.veilStyle}
              onDisplay={flight.open}
            />
          </View>
          {card && colors ? (
            <Animated.View style={[{ paddingHorizontal: SIDE }, flight.wordsStyle]}>
              <CardWords card={card} owned={owned} acquiredDay={acquiredDay} width={wordsWidth} />
            </Animated.View>
          ) : null}
        </>
      )}
    </Animated.View>
  );
}
