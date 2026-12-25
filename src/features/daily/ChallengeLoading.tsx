import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { WAITING_BACK } from '@/components/CardBack';
import { EIGHT_IN_GRID } from '@/features/onboarding/frames';
import { Page, StillCard } from '@/features/onboarding/Page';

import { ChallengeTop } from './ChallengeTop';
import { CARD_PLACE } from './layout';
import { KEYS_Y } from './Sorting';
import { Big, WORD_PLACE } from './TopWord';

const TOTAL = EIGHT_IN_GRID.length;

// While the cards of today load: the challenge with a card face down, in the place of the first one.
export function ChallengeLoading({ onBack }: { onBack: () => void }) {
  return (
    <>
      <ChallengeTop total={TOTAL} onBack={onBack} />
      <Page>
        <View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={WORD_PLACE}
        >
          <Big size={92}>{`${TOTAL} cards`}</Big>
        </View>
        <StillCard {...CARD_PLACE} back={WAITING_BACK} />
        <AppText
          testID="challenge-loading"
          align="center"
          accessibilityLiveRegion="polite"
          maxFontSizeMultiplier={1.4}
          style={{
            position: 'absolute',
            left: 28,
            right: 28,
            top: KEYS_Y,
            fontSize: 22,
            lineHeight: 32,
          }}
        >
          Getting today’s cards
        </AppText>
      </Page>
    </>
  );
}
