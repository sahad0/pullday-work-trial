import { MIN_TOUCH, spacing } from '@/theme';

import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

type Props = { label: string; value?: string; onPress: () => void; testID?: string };

// A big word to tap, with its current state on the right. With large text the state goes on its own line.
export function MenuRow({ label, value, onPress, testID }: Props) {
  return (
    <PressableScale
      testID={testID}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityValue={{ text: value }}
      style={(pressed) => ({
        minHeight: MIN_TOUCH,
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        alignContent: 'center',
        justifyContent: 'space-between',
        columnGap: spacing.md,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <AppText variant="subhead">{label}</AppText>
      {value ? (
        <AppText variant="subhead" color="primary">
          {value}
        </AppText>
      ) : null}
    </PressableScale>
  );
}
