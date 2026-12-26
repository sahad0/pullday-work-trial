import Animated from 'react-native-reanimated';

import { AppText } from '@/components/AppText';
import { useTheme } from '@/theme';

import { KEY } from './keyLook';
import { useKeyFade } from './useKeyFade';
import { useSecondsLeft } from './useSecondsLeft';
import { UNDO_MS } from './useUndoWindow';

const SIZE = 29;

// The seconds that are left, on the upper right corner of the undo key. Shown once on a phone.
export function UndoBadge({ canUndo }: { canUndo: boolean }) {
  const theme = useTheme();
  const seconds = useSecondsLeft(UNDO_MS);
  const fadeStyle = useKeyFade(canUndo ? 1 : 0, 0);

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          top: -13,
          right: -12,
          width: SIZE,
          height: SIZE,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: SIZE / 2,
          borderWidth: 2,
          borderColor: theme.cream,
          backgroundColor: theme.primary,
        },
        fadeStyle,
      ]}
    >
      <AppText
        weight="extraBold"
        color="textOnPrimary"
        maxFontSizeMultiplier={KEY.maxFontScale}
        numberOfLines={1}
        style={{ fontSize: 12.5, lineHeight: 18, letterSpacing: -0.2 }}
      >
        {`${seconds}s`}
      </AppText>
    </Animated.View>
  );
}
