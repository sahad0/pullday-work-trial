import { View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import type { ServerCard } from '@/api/types';
import { frameSizes } from '@/components/CardFrame';
import { HeldCard } from '@/components/HeldCard';
import { shadowRoom } from '@/components/ThickCard';
import { Hand } from '@/features/onboarding/Hand';
import { usePage } from '@/features/onboarding/Page';
import { RARITIES } from '@/theme';
import { formatCardName } from '@/utils/format';

import { CARD_PLACE, PILE_SIZE } from './layout';
import { GRADES } from './rarity';
import { useDeckCard } from './useDeckCard';
import type { SwipeCardState } from './useSwipeCard';

type Props = { cards: ServerCard[]; top: number; swipe: SwipeCardState };

// The card on top and the one behind it. The one after that is there too but unseen, only to load its photo.
// They are not inside the page, because the top one moves in the same dp as the finger. A picture keeps its
// key when it becomes the next one and then the top one, so its photo stays loaded.
export function SwipeDeck({ cards, top, swipe }: Props) {
  const page = usePage();
  const width = CARD_PLACE.size * page.scale;
  const height = frameSizes(width).height;
  const card = cards[top];
  // The last one is drawn on top.
  const pile = cards.map((_, position) => position).slice(top, top + PILE_SIZE).reverse();
  const place = { left: page.left + CARD_PLACE.x * page.scale - width / 2, top: page.top + CARD_PLACE.y * page.scale - height / 2 };

  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', width, height, ...place }}>
      {pile.map((position) => (
        <CardPicture
          key={cards[position].id}
          card={cards[position]}
          position={position}
          keepAsPicture={position <= top + 1}
          width={width}
          swipe={swipe}
        />
      ))}
      <TouchLayer card={card} width={width} height={height} swipe={swipe} />
    </View>
  );
}

type PictureProps = { card: ServerCard; position: number; keepAsPicture: boolean; width: number; swipe: SwipeCardState };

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

// What the finger holds: an empty layer that moves with the top card. It stays the same view for all
// eight, so the next card can be swiped at once.
function TouchLayer({ card, width, height, swipe }: { card: ServerCard; width: number; height: number; swipe: SwipeCardState }) {
  const { x, y, angle, handShown } = swipe;
  const moveStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }, { rotate: `${angle.value}deg` }],
  }));
  const handStyle = useAnimatedStyle(() => ({ opacity: handShown.value }));

  return (
    <GestureDetector gesture={swipe.gesture}>
      <Animated.View
        testID="swipe-card"
        collapsable={false}
        accessible
        accessibilityLabel={`${formatCardName(card.cardName)}, ${card.setName}. Sort it with the buttons below.`}
        accessibilityActions={GRADES.map(({ rarity }) => ({ name: rarity, label: `Grade as ${RARITIES[rarity].label}` }))}
        onAccessibilityAction={({ nativeEvent }) => {
          const grade = GRADES.find(({ rarity }) => rarity === nativeEvent.actionName);
          if (grade) swipe.grade(grade.rarity);
        }}
        style={[{ width, height }, moveStyle]}
      >
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: width * 0.6, top: height * 0.72 }, handStyle]}>
          <Hand />
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}
