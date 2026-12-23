import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { scale } from '@/utils/scale';

import { TEXT_MARGIN } from './layout';

type Props = { title: string; text?: string; align?: 'left' | 'center' };

export function Headline({ title, text, align }: Props) {
  return (
    <View style={{ marginTop: scale(17), paddingHorizontal: TEXT_MARGIN }}>
      <AppText variant="headline" align={align} accessibilityRole="header">
        {title}
      </AppText>
      {text ? (
        <AppText variant="heading" weight="medium" align={align}>
          {text}
        </AppText>
      ) : null}
    </View>
  );
}
