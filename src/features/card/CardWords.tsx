import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { LateValue } from '@/components/LateValue';
import { MiniCard } from '@/components/MiniCard';
import { ValueBar } from '@/components/ValueBar';
import { cardColors, FADED, RARITIES } from '@/theme';
import { formatMonthDay } from '@/utils/day';
import { GIANT_SPACING, giantWidth } from '@/utils/giantText';

import type { CardLayout } from './cardLayout';
import type { KnownCard } from './useCard';

const SIZE = 58; // of the giant rarity. All numbers here are for a screen DESIGN_WIDTH wide.
const WORD_LEFT = 60; // from the small card to the word
const SHARE_WIDTH = 64;

type Props = {
  card: KnownCard;
  owned?: boolean;
  acquiredDay?: string;
  share?: string; // "1 in 10". Only when the server sends it.
  isLoading: boolean; // The share is still on its way.
  layout: CardLayout;
};

// The rarity as a giant word, how many cards have it, and since when the card is in the binder.
export function CardWords({ card, owned, acquiredDay, share, isLoading, layout }: Props) {
  const { unit, words, fontScale, screenWidth } = layout;
  const { label } = RARITIES[card.rarity];
  const word = label.toLowerCase();
  const room = screenWidth - 54 * unit;

  let since: string | undefined;
  if (owned) since = acquiredDay ? `since ${formatMonthDay(acquiredDay)}` : 'in your binder';

  // "common" is so long that the share goes on the line below it, after the day. So the day never moves.
  const end = (WORD_LEFT + giantWidth(word) * SIZE + SHARE_WIDTH * fontScale) * unit;
  const isBeside = end < room;
  const mayHaveShare = isLoading || share !== undefined;
  const bar = (
    <ValueBar
      width={SHARE_WIDTH * 0.8 * unit}
      height={14 * unit}
      style={{ marginLeft: 8 * unit }}
    />
  );

  let spoken = share ? `${label}, ${share} cards.` : `${label}.`;
  if (owned) spoken += ` In your binder. ${since}`;
  if (owned === false) spoken += ' Not in your binder yet. Win it in a pull.';

  return (
    <View
      accessible
      accessibilityLabel={spoken}
      style={{ position: 'absolute', left: 30 * unit, width: room, top: words.top }}
    >
      <View
        style={{
          height: words.rarityHeight,
          flexDirection: 'row',
          alignItems: 'center',
          gap: (WORD_LEFT - 36) * unit,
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
            fontSize: SIZE * unit,
            lineHeight: words.rarityHeight,
            letterSpacing: GIANT_SPACING * SIZE * unit,
            opacity: owned === false ? FADED : 1,
          }}
        >
          {word}
        </AppText>
        {isBeside && mayHaveShare ? (
          <LateValue waiting={bar} style={{ marginTop: 22 * unit, marginLeft: -8 * unit }}>
            {share ? <AppText variant="large">{share}</AppText> : null}
          </LateValue>
        ) : null}
      </View>
      {owned === false ? null : ( // A poster is there for a card the user does not have.
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          {since ? <AppText variant="large">{since}</AppText> : null}
          {!isBeside && mayHaveShare ? (
            <LateValue waiting={bar}>
              {share ? (
                <AppText variant="large">{since ? `, ${share} cards` : `${share} cards`}</AppText>
              ) : null}
            </LateValue>
          ) : null}
        </View>
      )}
    </View>
  );
}
