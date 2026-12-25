import { useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { FadeUp } from '@/components/FadeUp';
import { MiniCard } from '@/components/MiniCard';
import { cardColors, FADED, RARITIES } from '@/theme';
import { formatMonthDay } from '@/utils/day';
import { formatCardName } from '@/utils/format';
import { GIANT_SPACING } from '@/utils/giantText';

import { CardFacts, MissingFacts } from './CardFacts';
import { CardHero } from './CardHero';
import { cardLayout } from './cardLayout';
import { CardPage } from './CardPage';
import type { CardViewProps } from './CardScreen';
import { GiantName } from './GiantName';
import { useCardFlight } from './useCardFlight';
import { useCardTouch } from './useCardTouch';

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
  const touch = useCardTouch({
    width: layout.photo.width,
    ready: flight.landed && !flight.inFlight,
    shines,
  });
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
          style={[
            { position: 'absolute', left: 28 * unit, right: 24 * unit, top: layout.factsTop },
            flight.factsStyle,
          ]}
        >
          <FadeUp delay={0}>
            {facts ? (
              <CardFacts
                facts={facts}
                muted={owned === false}
                unit={unit}
                fontScale={layout.fontScale}
              />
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
          accessibilityLabel={
            owned === undefined
              ? RARITIES[card.rarity].label
              : `${RARITIES[card.rarity].label}. ${owned ? `In your binder. ${note}` : `Not in your binder yet. ${note}`}`
          }
          style={[
            { position: 'absolute', left: 30 * unit, right: 24 * unit, top: words.top },
            flight.wordsStyle,
          ]}
        >
          <View
            style={{
              height: words.rarityHeight,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 26 * unit,
            }}
          >
            <MiniCard
              width={36 * unit}
              colors={cardColors(card.rarity, owned !== false)}
              checked={owned}
            />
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

function useLayout(name: string) {
  const { width: screenWidth, height: screenHeight } = useSafeAreaFrame(); // not useWindowDimensions, see usePage
  const { fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  return cardLayout(name, { screenWidth, screenHeight, insets, fontScale });
}
