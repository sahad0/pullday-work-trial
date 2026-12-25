import { View } from 'react-native';

import { spacing } from '@/theme';
import { scale } from '@/utils/scale';

import { AppText } from './AppText';
import { Button, type ButtonProps } from './Button';
import { CardBack } from './CardBack';
import { Blob, Burst } from './Shapes';

type Props = {
  title: string;
  message?: string;
  action?: Pick<ButtonProps, 'label' | 'icon' | 'onPress' | 'loading'>;
};

// Fills the screen when there is nothing to show: an error, no internet, or an empty list.
export function StateView({ title, message, action }: Props) {
  return (
    <View
      style={{ flex: 1, justifyContent: 'center', gap: spacing.lg, paddingVertical: spacing.lg }}
    >
      <CardArt />
      <View style={{ gap: spacing.sm }}>
        <AppText variant="title" align="center" accessibilityRole="header">
          {title}
        </AppText>
        {message ? (
          <AppText color="textSecondary" align="center">
            {message}
          </AppText>
        ) : null}
      </View>
      {action ? <Button {...action} /> : null}
    </View>
  );
}

function CardArt() {
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ position: 'absolute' }}>
        <Blob width={scale(235)} color="peach" />
      </View>
      <View style={{ transform: [{ rotate: '-6deg' }] }}>
        <CardBack width={scale(98)} />
      </View>
      <View style={{ position: 'absolute', top: 0, right: spacing.lg }}>
        <Burst width={scale(64)} />
      </View>
    </View>
  );
}
