import type { ServerCardPage } from '@/api/types';

import type { CardLayout } from './cardLayout';
import { CopiesSection } from './copies/CopiesSection';
import { PricePoster } from './price/PricePoster';
import { PullStrip } from './PullStrip';
import { SetSection } from './set/SetSection';
import { StoryPoster } from './story/StoryPoster';
import { useParts } from './useParts';

export type BodyProps = {
  facts?: ServerCardPage; // undefined while they load
  owned?: boolean;
  acquiredDay?: string;
  layout: CardLayout;
  inPlace: boolean; // The card has landed.
};

// Everything below the first screen. The top of the first poster is on the first screen, so it is there from the
// start, also without its values. The parts after it are far below the screen, and come one by one when the card has
// landed. Each part leaves out what the server did not send.
export function CardBody({ facts, owned, acquiredDay, layout, inPlace }: BodyProps) {
  const { unit } = layout;
  const parts = useParts(facts && inPlace ? 3 : 0);
  const hasPrices = !facts || facts.priceHistory.length > 1;

  return (
    <>
      {owned === false ? <PullStrip unit={unit} /> : null}
      {hasPrices ? <PricePoster history={facts?.priceHistory} layout={layout} /> : null}
      {facts && parts > 0 ? <CopiesSection card={facts} owned={owned} unit={unit} /> : null}
      {facts && parts > 1 ? <StoryPoster card={facts} unit={unit} /> : null}
      {facts && parts > 2 ? (
        <SetSection card={facts} owned={owned} acquiredDay={acquiredDay} unit={unit} />
      ) : null}
    </>
  );
}
