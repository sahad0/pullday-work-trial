import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { scale } from '@/utils/scale';

import { Arrive } from './Arrive';
import { TEXT_MARGIN } from './layout';

type Props = { title: string; text?: string; align?: 'left' | 'center' };

export function Headline({ title, text, align }: Props) {
  const bone = align === 'center' ? undefined : 'text';

  return (
    <View style={{ marginTop: scale(17), paddingHorizontal: TEXT_MARGIN }}>
      <Arrive order={2} bone={bone}>
        <AppText variant="headline" align={align} accessibilityRole="header">
          {title}
        </AppText>
      </Arrive>
      {text ? (
        <Arrive order={2.5} bone={bone}>
          <AppText variant="heading" weight="medium" align={align}>
            {text}
          </AppText>
        </Arrive>
      ) : null}
    </View>
  );
}
