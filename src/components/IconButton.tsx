import { MIN_TOUCH, radius, useTheme, type ColorName } from '@/theme';

import { Icon, type IconName } from './Icon';
import { PressableScale } from './PressableScale';

// The space around the icon, inside the touch area. Move the button out by this to line up the icon itself.
export const ICON_SPACE = 12;

type Props = {
  icon: IconName;
  onPress: () => void;
  accessibilityLabel: string;
  color?: ColorName;
  testID?: string;
};

export function IconButton({ icon, onPress, accessibilityLabel, color, testID }: Props) {
  const theme = useTheme();

  return (
    <PressableScale
      testID={testID}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={(pressed) => ({
        width: MIN_TOUCH,
        height: MIN_TOUCH,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: radius.full,
        backgroundColor: pressed ? theme.surfaceMuted : undefined,
      })}
    >
      <Icon name={icon} color={color} />
    </PressableScale>
  );
}
