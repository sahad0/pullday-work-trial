import { MIN_TOUCH, radius, useTheme, type ColorName } from '@/theme';

import { Icon, type IconName } from './Icon';
import { PressableScale } from './PressableScale';

type Props = {
  icon: IconName;
  onPress: () => void;
  accessibilityLabel: string;
  color?: ColorName;
  disabled?: boolean;
  testID?: string;
};

export function IconButton({ icon, onPress, accessibilityLabel, color, disabled = false, testID }: Props) {
  const theme = useTheme();

  return (
    <PressableScale
      testID={testID}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      style={(pressed) => ({
        width: MIN_TOUCH,
        height: MIN_TOUCH,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: radius.full,
        backgroundColor: pressed ? theme.surfaceMuted : undefined,
        opacity: disabled ? 0.5 : 1,
      })}
    >
      <Icon name={icon} color={color} />
    </PressableScale>
  );
}
