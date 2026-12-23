import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { spacing } from '@/theme';

import { Dot } from './Dot';
import { TEXT_MARGIN } from './layout';

export function SavedProgress({ saved, total }: { saved: number; total: number }) {
  return (
    <View style={{ gap: spacing.md, paddingHorizontal: TEXT_MARGIN }}>
      <AppText testID="swipe-progress" variant="heading" weight="medium">
        {saved} of {total} saved
      </AppText>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ flexDirection: 'row', justifyContent: 'space-between' }}
      >
        {Array.from({ length: total }, (_, index) => (
          <Dot key={index} status={index < saved ? 'done' : 'empty'} order={index} />
        ))}
      </View>
    </View>
  );
}
