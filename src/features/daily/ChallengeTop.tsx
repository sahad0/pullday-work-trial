import { Pressable, View } from 'react-native';

import type { Rarity } from '@/api/contract';
import { AppText } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import { MARK } from '@/features/onboarding/frames';
import { Page, usePage } from '@/features/onboarding/Page';
import { MIN_TOUCH } from '@/theme';

import { Marks } from './Marks';

type Props = { current: number; done: Rarity[]; total: number; onBack: () => void };

// Back, one mark for each card, and the number of this card.
export function ChallengeTop({ current, done, total, onBack }: Props) {
  const touch = MIN_TOUCH / usePage().scale; // The page is smaller on a small screen, the finger is not.

  return (
    <Page>
      <Pressable
        testID="challenge-back"
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel="Back to Today. Your progress is saved"
        style={({ pressed }) => ({
          position: 'absolute',
          left: 32 - touch / 2,
          top: MARK.y - touch / 2,
          width: touch,
          height: touch,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: pressed ? 0.4 : 1,
        })}
      >
        <Icon name="arrowLeft" size={27} strokeWidth={2.4} />
      </Pressable>
      <Marks x={74} total={total} done={done} />
      <View style={{ position: 'absolute', right: 26, top: 60, height: 40, justifyContent: 'center' }}>
        <AppText
          testID="swipe-progress"
          weight="extraBold"
          maxFontSizeMultiplier={1.4}
          accessibilityLabel={`Card ${current} of ${total}`}
          style={{ fontSize: 18, lineHeight: 26 }}
        >
          {current}/{total}
        </AppText>
      </View>
    </Page>
  );
}
