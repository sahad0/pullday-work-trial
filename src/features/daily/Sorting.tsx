import type { ServerCard } from '@/api/types';
import { Page } from '@/features/onboarding/Page';

import { EightInGrid } from './AllSorted';
import { GradeKey } from './GradeKey';
import { CARD_PLACE } from './layout';
import { GRADES } from './rarity';
import { ResultCards } from './ResultCard';
import { SwipeDeck } from './SwipeDeck';
import { SwipeHint } from './SwipeHint';
import { TopWord } from './TopWord';
import type { Result } from './useChallenge';
import type { SwipeCardState } from './useSwipeCard';

export const KEYS_Y = 744; // the top of the three keys

type Props = {
  cards: ServerCard[];
  answered: number; // so this is also the place of the card on top
  result: Result | null;
  isFirstTime: boolean;
  swipe: SwipeCardState;
};

// One giant word at the top answers the card, and three thick keys are at the bottom.
// While the result of the last card is shown, the eight already take the empty place.
export function Sorting({ cards, answered, result, isFirstTime, swipe }: Props) {
  const card = cards[answered];

  return (
    <>
      <Page>
        <TopWord isLast={answered === cards.length - 1} result={result} swipe={swipe} />
        {card ? null : <EightInGrid rarities={cards.map(({ rarity }) => rarity)} arrive />}
      </Page>
      {card ? (
        <>
          <SwipeDeck cards={cards} top={answered} swipe={swipe} />
          <ResultCards card={card} result={result} />
        </>
      ) : null}
      {/* A page of its own that starts below the card: a screen reader on Android reads from top to bottom. */}
      <Page from={KEYS_Y}>
        {GRADES.map((grade, index) => (
          <GradeKey key={grade.rarity} grade={grade} x={22 + index * 125.5} disabled={!card} result={result} swipe={swipe} />
        ))}
      </Page>
      {isFirstTime ? <SwipeHint y={CARD_PLACE.y + 216} /> : null}
    </>
  );
}
