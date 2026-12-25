import { View } from 'react-native';

import type { Rarity } from '@/api/contract';
import { AppText } from '@/components/AppText';
import { BackButton } from '@/components/BackButton';
import { MARK } from '@/features/onboarding/frames';
import { middleAt, Page, usePage } from '@/features/onboarding/Page';
import { MIN_TOUCH } from '@/theme';

import { Marks } from './Marks';

type Props = {
  done?: Rarity[]; // of the cards that are sorted. Without it the cards are still loading.
  total: number;
  onBack: () => void;
};

// Back, one mark for each card, and how many are sorted.
export function ChallengeTop({ done, total, onBack }: Props) {
  const { scale } = usePage();

  return (
    <Page>
      <View
        style={[
          middleAt(44, MARK.y, MIN_TOUCH, MIN_TOUCH),
          // The page is smaller on a small screen, the finger is not.
          { transform: [{ scale: 1 / scale }] },
        ]}
      >
        <BackButton
          testID="challenge-back"
          accessibilityHint="Goes to Today. Your progress is saved"
          onPress={onBack}
        />
      </View>
      <Marks x={90} total={total} done={done ?? []} />
      <View
        style={{ position: 'absolute', right: 26, top: 60, height: 40, justifyContent: 'center' }}
      >
        {done ? (
          <AppText
            testID="swipe-progress"
            weight="extraBold"
            maxFontSizeMultiplier={1.4}
            accessibilityLabel={`${done.length} of ${total} sorted`}
            style={{ fontSize: 18, lineHeight: 26 }}
          >
            {done.length} / {total}
          </AppText>
        ) : null}
      </View>
    </Page>
  );
}
