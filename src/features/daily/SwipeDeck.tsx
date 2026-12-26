import { View, type ViewStyle } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import type { ServerCard } from '@/api/types';
import { HeldCard } from '@/components/HeldCard';
import { shadowRoom } from '@/components/ThickCard';
import { Hand } from '@/features/onboarding/Hand';
import { usePage } from '@/features/onboarding/Page';
import { RARITIES } from '@/theme';
import { formatCardName } from '@/utils/format';

import { UNDO_LABEL } from './keyLook';
import { PILE_SIZE, TOUCH_TOP } from './layout';
import { GRADES } from './rarity';
import { useCardPlace } from './useCardPlace';
import { useDeckCard } from './useDeckCard';
import type { SwipeCardState } from './useSwipeCard';

type Props = { cards: ServerCard[]; top: number; swipe: SwipeCardState };

// The card on top and the one behind it. The one after that is there too but unseen, only to load its photo.
// They are not inside the page, because the top one moves in the same dp as the finger. A picture keeps its
// key when it becomes the next one and then the top one, so its photo stays loaded. The last graded card is there
// too, unseen, as long as it can be taken back: so it comes back with its photo, without waiting for React.
export function SwipeDeck({ cards, top, swipe }: Props) {
  const page = usePage();
  const { x, y, width, height } = useCardPlace();
  const touchTop = page.top + TOUCH_TOP * page.scale;
  // The last one is drawn on top.
  const pile = cards
    .map((_, position) => position)
    .slice(swipe.canUndo ? top - 1 : top, top + PILE_SIZE)
    .reverse();

  return (
    <>
      <View
        pointerEvents="none"
        style={{ position: 'absolute', width, height, left: x - width / 2, top: y - height / 2 }}
      >
        {pile.map((position) => (
          <CardPicture
            key={cards[position].id}
            card={cards[position]}
            position={position}
            keepAsPicture={position >= top && position <= top + 1}
            width={width}
            swipe={swipe}
          />
        ))}
        <MovingHand width={width} height={height} swipe={swipe} />
      </View>
      {/* What the finger touches. It stays still and is as wide as the screen, so it is also there while a card
          flies away, and a swipe can start where the last one ended. */}
      <GestureDetector gesture={swipe.gesture}>
        <View
          collapsable={false}
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: touchTop,
            height: y + height / 2 - touchTop,
          }}
        >
          <SpokenCard
            card={cards[top]}
            swipe={swipe}
            style={{ width, height, left: x - width / 2, top: y - height / 2 - touchTop }}
          />
        </View>
      </GestureDetector>
    </>
  );
}

type PictureProps = {
  card: ServerCard;
  position: number;
  keepAsPicture: boolean;
  width: number;
  swipe: SwipeCardState;
};

function CardPicture({ card, position, keepAsPicture, width, swipe }: PictureProps) {
  const style = useDeckCard(position, swipe);

  // Android draws the visible cards once and then only moves the pictures: a blurred shadow is slow to draw.
  // needsOffscreenAlphaCompositing: with reduced motion the card fades as a whole. Else the blank card under
  // the photo shines through.
  return (
    <Animated.View
      needsOffscreenAlphaCompositing
      renderToHardwareTextureAndroid={keepAsPicture}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ position: 'absolute' }, shadowRoom(width), style]}
    >
      <HeldCard card={card} width={width} />
    </Animated.View>
  );
}

// The hand that shows a new user the three ways. It lies on the top card and moves with it.
function MovingHand({
  width,
  height,
  swipe,
}: {
  width: number;
  height: number;
  swipe: SwipeCardState;
}) {
  const { x, y, angle, handShown } = swipe;
  const moveStyle = useAnimatedStyle(() => ({
    opacity: handShown.value,
    transform: [{ translateX: x.value }, { translateY: y.value }, { rotate: `${angle.value}deg` }],
  }));

  return (
    <Animated.View style={[{ width, height }, moveStyle]}>
      <View style={{ position: 'absolute', left: width * 0.6, top: height * 0.72 }}>
        <Hand />
      </View>
    </Animated.View>
  );
}

const UNDO = { name: 'undo', label: UNDO_LABEL };

// The top card for a screen reader. It stays in the touch area, where a finger that explores the screen finds it.
function SpokenCard({
  card,
  swipe: { grade, canUndo, undo },
  style,
}: {
  card: ServerCard;
  swipe: SwipeCardState;
  style: ViewStyle;
}) {
  return (
    <View
      testID="swipe-card"
      collapsable={false}
      accessible
      accessibilityLabel={`${formatCardName(card.cardName)}, ${card.setName}. Sort it with the buttons below.`}
      accessibilityActions={[
        ...GRADES.map(({ rarity }) => ({
          name: rarity,
          label: `Grade as ${RARITIES[rarity].label}`,
        })),
        ...(canUndo ? [UNDO] : []),
      ]}
      onAccessibilityAction={({ nativeEvent }) => {
        if (nativeEvent.actionName === UNDO.name) return undo();
        const chosen = GRADES.find(({ rarity }) => rarity === nativeEvent.actionName);
        if (chosen) grade(chosen.rarity);
      }}
      style={[{ position: 'absolute' }, style]}
    />
  );
}
