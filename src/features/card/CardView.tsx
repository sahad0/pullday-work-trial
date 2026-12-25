import { useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { frameSizes } from '@/components/CardFrame';
import { FadeUp } from '@/components/FadeUp';
import { MiniCard } from '@/components/MiniCard';
import { cardColors, FADED, MIN_TOUCH, RARITIES, typography } from '@/theme';
import { formatMonthDay } from '@/utils/day';
import { formatCardName } from '@/utils/format';
import { fitGiant, GIANT_DOT, GIANT_SPACING } from '@/utils/giantText';
import { DESIGN_WIDTH } from '@/utils/scale';

import { CardFacts, factsHeight, MissingFacts } from './CardFacts';
import { CardHero } from './CardHero';
import { CardPage } from './CardPage';
import type { CardViewProps } from './CardScreen';
import { DOT_GAP, GiantName, LINE_STEP } from './GiantName';
import { useCardFlight } from './useCardFlight';
import { useCardTouch } from './useCardTouch';

const NAME_SIZES = [100, 84, 60]; // the largest size on one, two and three lines

// The page of a card: the name is the title of the page, and its full stop is a small card in the colour of the rarity.
export function CardView({
  id,
  card,
  largeUrl,
  facts,
  factsFailed,
  offline,
  owned,
  acquiredDay,
  shines,
  from,
  leave,
  problem,
}: CardViewProps) {
  const layout = useLayout(card ? formatCardName(card.cardName) : '');
  const { unit, words } = layout;
  let rotation = card?.rarity === 'common' ? -3 : 3;
  if (owned === false) rotation = 0;
  const flight = useCardFlight({ from, to: layout.photo, rotation, leave });
  const touch = useCardTouch({ width: layout.photo.width, ready: flight.landed && !flight.inFlight, shines });
  const opacity = owned === false ? FADED : 1;

  let note = 'win it in a pull';
  if (owned) note = acquiredDay ? `since ${formatMonthDay(acquiredDay)}` : 'in your binder';

  return (
    <CardPage id={id} flight={flight} problem={problem}>
      {card ? (
        <GiantName
          {...layout.name}
          label={formatCardName(card.cardName)}
          unit={unit}
          opacity={opacity}
          skin={cardColors(card.rarity, owned !== false)}
          flight={flight}
        />
      ) : null}
      {card && (facts || factsFailed) ? (
        <Animated.View
          style={[{ position: 'absolute', left: 28 * unit, right: 24 * unit, top: layout.factsTop }, flight.factsStyle]}
        >
          <FadeUp delay={0}>
            {facts ? (
              <CardFacts facts={facts} muted={owned === false} unit={unit} fontScale={layout.fontScale} />
            ) : (
              <MissingFacts offline={offline} unit={unit} />
            )}
          </FadeUp>
        </Animated.View>
      ) : null}
      <CardHero
        card={card}
        owned={owned}
        largeUrl={largeUrl}
        shines={shines}
        place={layout.photo}
        flight={flight}
        touch={touch}
      />
      {card ? (
        <Animated.View
          accessible
          accessibilityLabel={owned === undefined ? RARITIES[card.rarity].label : `${RARITIES[card.rarity].label}. ${owned ? `In your binder. ${note}` : `Not in your binder yet. ${note}`}`}
          style={[{ position: 'absolute', left: 30 * unit, right: 24 * unit, top: words.top }, flight.wordsStyle]}
        >
          <View style={{ height: words.rarityHeight, flexDirection: 'row', alignItems: 'center', gap: 26 * unit }}>
            <MiniCard width={36 * unit} colors={cardColors(card.rarity, owned !== false)} checked={owned} />
            <AppText
              weight="extraBold"
              allowFontScaling={false}
              style={{
                fontSize: 60 * unit,
                lineHeight: words.rarityHeight,
                letterSpacing: GIANT_SPACING * 60 * unit,
                opacity,
              }}
            >
              {RARITIES[card.rarity].label.toLowerCase()}
            </AppText>
          </View>
          {owned === undefined ? null : <AppText variant="large">{note}</AppText>}
        </Animated.View>
      ) : null}
    </CardPage>
  );
}

// Where everything is. The name, the facts and the words get their room first, and the card takes what is left. So
// the place of the card is known before anything is drawn, and it can fly there.
function useLayout(name: string) {
  const { width: screenWidth, height: screenHeight } = useSafeAreaFrame(); // not useWindowDimensions, see usePage
  const { fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const unit = screenWidth / DESIGN_WIDTH;

  const sizes = NAME_SIZES.map((size) => size * unit);
  const { lines, size } = fitGiant(name, screenWidth - 36 * unit, sizes, GIANT_DOT.width + DOT_GAP);
  const stageTop = insets.top + MIN_TOUCH;
  // A short name of one line keeps the same place, whatever its size.
  const baseline = stageTop + (lines.length === 1 ? 96 * unit : 0.86 * size);
  const nameBottom = baseline + (lines.length - 1) * LINE_STEP * size + 0.24 * size;
  const factsTop = nameBottom + 10 * unit;
  const factsBottom = factsTop + factsHeight(fontScale);

  const rarityHeight = 72 * unit;
  const noteHeight = typography.large.lineHeight * Math.min(fontScale, typography.large.maxScale);
  const wordsTop = screenHeight - insets.bottom - 14 * unit - noteHeight - rarityHeight;

  const room = wordsTop - factsBottom - 30 * unit;
  const whole = frameSizes(1);
  const frameWidth = Math.min(296 * unit, room / (whole.height + whole.depth));
  const { height, margin, photoWidth } = frameSizes(frameWidth);

  return {
    unit,
    fontScale,
    factsTop,
    name: { lines, size, baseline },
    photo: {
      x: (screenWidth - frameWidth) / 2 + margin,
      y: (factsBottom + wordsTop - height) / 2 + margin,
      width: photoWidth,
    },
    words: { top: wordsTop, rarityHeight },
  };
}
