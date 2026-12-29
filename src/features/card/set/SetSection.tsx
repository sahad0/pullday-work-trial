import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ServerCardPage } from '@/api/types';
import { AppText } from '@/components/AppText';
import { GiantDot } from '@/components/GiantDot';
import { useCollection } from '@/features/collection/useCollection';
import { cardColors } from '@/theme';
import { fitLine, GIANT_LINE, GIANT_SPACING } from '@/utils/giantText';

import { Section } from '../Section';
import { SetCard } from './SetCard';
import { SetFacts } from './SetFacts';
import { setTitle } from './setTitle';

// All numbers are for a screen DESIGN_WIDTH wide.
const TITLE = { size: 54, room: 330 };
const SIDE = 28;
const TILTS = [-1.6, 1.4, 1.2, -1.4]; // in degrees, as in the binder

type Props = { card: ServerCardPage; owned?: boolean; acquiredDay?: string; unit: number };

// The last part of the page: the cards of the same set, fewest copies first, and what is printed on this card.
export function SetSection({ card, owned, acquiredDay, unit }: Props) {
  const insets = useSafeAreaInsets();
  const collection = useCollection().data;
  const { setCards } = card;
  const title = setCards ? setTitle(card.population, setCards) : 'its set';
  const size = fitLine(title, TITLE.size, TITLE.room) * unit;

  const isOwned = (id: string) =>
    id === card.id ? owned !== false : (collection?.some((won) => won.cardId === id) ?? false);
  const cards = setCards && [card, ...setCards].sort((a, b) => a.population - b.population);

  return (
    <Section
      color="page"
      edge={33 * unit}
      up={64 * unit}
      testID="set"
      style={{ paddingTop: 72 * unit, paddingBottom: 40 * unit + insets.bottom }}
    >
      <View style={{ marginHorizontal: SIDE * unit }}>
        <View
          accessible
          accessibilityRole="header"
          accessibilityLabel={setCards ? `${title} in its set` : title}
          style={{ flexDirection: 'row', alignItems: 'flex-end' }}
        >
          <AppText
            weight="extraBold"
            allowFontScaling={false}
            style={{
              fontSize: size,
              lineHeight: size * GIANT_LINE,
              letterSpacing: GIANT_SPACING * size,
            }}
          >
            {title}
          </AppText>
          <View
            style={{
              marginLeft: size * 0.07,
              marginBottom: size * 0.36,
              transform: [{ rotate: '9deg' }],
            }}
          >
            <GiantDot size={size} skin={cardColors(card.rarity, owned !== false)} />
          </View>
        </View>
        {setCards ? <AppText variant="large">in its set</AppText> : null}
      </View>
      {cards && cards.length > 1 ? (
        <ScrollView
          horizontal
          testID="set-row"
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            gap: 16 * unit,
            paddingHorizontal: SIDE * unit,
            paddingVertical: 12 * unit,
          }}
        >
          {cards.map((item, index) => (
            <SetCard
              key={item.id}
              card={item}
              owned={isOwned(item.id)}
              isThisCard={item.id === card.id}
              tilt={TILTS[index % TILTS.length]}
              unit={unit}
            />
          ))}
        </ScrollView>
      ) : null}
      <SetFacts card={card} acquiredDay={acquiredDay} unit={unit} />
    </Section>
  );
}
