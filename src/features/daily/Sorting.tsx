import type { ServerCard } from '@/api/types';
import { Page } from '@/features/onboarding/Page';

import { EightInGrid } from './AllSorted';
import { GradeKey } from './GradeKey';
import { KeyStar } from './KeyStar';
import { CARD_PLACE } from './layout';
import { GRADES } from './rarity';
import { SwipeDeck } from './SwipeDeck';
import { SwipeHint } from './SwipeHint';
import { TopWord } from './TopWord';
import { UndoKey } from './UndoKey';
import { useAtRest } from './useAtRest';
import type { Result } from './useChallenge';
import type { SwipeCardState } from './useSwipeCard';
import type { UndoWindow } from './useUndoWindow';

export const KEYS_Y = 750; // the top of the three keys
const UNDO_Y = 678; // the top of the undo key, between the card and those three
const keyX = (index: number) => 22 + index * 125.5;

type Props = {
  cards: ServerCard[];
  answered: number; // so this is also the place of the card on top
  result: Result | null;
  isFirstTime: boolean;
  undoWindow: UndoWindow;
  swipe: SwipeCardState;
};

// One giant word at the top answers the card, and three thick keys are at the bottom.
// While the result of the last card is shown, the eight already take the empty place.
export function Sorting({ cards, answered, result, isFirstTime, undoWindow, swipe }: Props) {
  const card = cards[answered];
  const atRest = useAtRest(swipe, answered);

  return (
    <>
      <Page>
        <TopWord
          isLast={answered === cards.length - 1}
          result={result}
          atRest={atRest}
          swipe={swipe}
        />
        {card ? null : <EightInGrid rarities={cards.map(({ rarity }) => rarity)} arrive />}
      </Page>
      {card ? <SwipeDeck cards={cards} top={answered} swipe={swipe} /> : null}
      {/* After the deck, so it takes its own touches. */}
      <Page from={UNDO_Y}>
        <UndoKey undoWindow={undoWindow} isHidden={answered === 0 || !card} onUndo={swipe.undo} />
      </Page>
      {/* A page of its own that starts below the card: a screen reader on Android reads from top to bottom. */}
      <Page from={KEYS_Y}>
        {GRADES.map((grade, index) => (
          <GradeKey
            key={grade.rarity}
            grade={grade}
            x={keyX(index)}
            disabled={!card}
            answered={answered}
            result={result}
            atRest={atRest}
            swipe={swipe}
          />
        ))}
        {/* After the keys, so it lies on top of them. A new one for each card, so it pops in each time. */}
        {result?.correct ? (
          <KeyStar
            key={result.card.id}
            keyX={keyX(GRADES.findIndex(({ rarity }) => rarity === result.guess))}
            atRest={atRest}
          />
        ) : null}
      </Page>
      {isFirstTime ? <SwipeHint y={CARD_PLACE.y + 210} /> : null}
    </>
  );
}
