import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { scale } from '@/utils/scale';

import { Arrive } from './Arrive';
import { TEXT_MARGIN } from './layout';

export function Headline({ title }: { title: string }) {
  return (
    <View style={{ marginTop: scale(17), paddingHorizontal: TEXT_MARGIN }}>
      <Arrive order={2} bone="text">
        <AppText variant="headline" accessibilityRole="header">
          {title}
        </AppText>
      </Arrive>
    </View>
  );
}
