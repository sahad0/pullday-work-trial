import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { AppText } from '@/components/AppText';
import { LINE } from '@/components/CardBack';
import { Icon } from '@/components/Icon';
import { PAGE } from '@/features/onboarding/frames';
import { usePage } from '@/features/onboarding/Page';
import { MIN_TOUCH, useTheme } from '@/theme';

import { KEY, PALE, UNDO_KEY, UNDO_LABEL } from './keyLook';
import { UndoBadge } from './UndoBadge';
import { UndoTimeLine } from './UndoTimeLine';
import { useKeyFade } from './useKeyFade';
import type { UndoWindow } from './useUndoWindow';

type Props = {
  undoWindow: UndoWindow;
  isHidden: boolean; // Before the first card is sorted, and after the last one. Its place stays empty.
  onUndo: () => void;
};

// A small key between the card and the grade keys. It is pale while there is nothing to undo.
// A line on its lower edge shows how much time is left.
export function UndoKey({ undoWindow, isHidden, onUndo }: Props) {
  const theme = useTheme();
  const { scale } = usePage();
  const reducedMotion = useReducedMotion();
  const { canUndo, isFirst, swipes, hasLimit } = undoWindow;

  const shownStyle = useKeyFade(isHidden ? 0 : 1);
  const paleStyle = useKeyFade(canUndo ? 1 : PALE);

  const pressed = useSharedValue(0);
  const pressTo = (value: number) => {
    pressed.value = withTiming(value, { duration: KEY.pressMs });
  };
  const faceStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: UNDO_KEY.push * pressed.value }],
  }));

  return (
    <Pressable
      testID="undo"
      onPress={onUndo}
      onPressIn={() => pressTo(1)}
      onPressOut={() => pressTo(0)}
      disabled={!canUndo}
      pointerEvents={canUndo ? 'auto' : 'none'}
      accessibilityRole="button"
      accessibilityLabel={UNDO_LABEL}
      accessibilityState={{ disabled: !canUndo }}
      accessibilityElementsHidden={isHidden}
      importantForAccessibility={isHidden ? 'no-hide-descendants' : 'auto'}
      style={{
        position: 'absolute',
        left: (PAGE.width - UNDO_KEY.width) / 2,
        top: 0,
        width: UNDO_KEY.width,
        // The page is smaller on a small screen, the finger is not. So the touch area goes on below the key.
        minHeight: MIN_TOUCH / scale,
      }}
    >
      {/* In the colour of the page, so the shadow of the card does not shine through the pale key. */}
      <Animated.View
        needsOffscreenAlphaCompositing
        style={[styles.ground, { backgroundColor: theme.background }, shownStyle]}
      >
        <Animated.View needsOffscreenAlphaCompositing style={[styles.key, paleStyle]}>
          <View style={[styles.side, { backgroundColor: theme.creamEdge }]} />
          {canUndo && hasLimit && !reducedMotion ? <UndoTimeLine swipes={swipes} /> : null}
          <Animated.View
            style={[
              styles.face,
              { borderColor: theme.creamEdge, backgroundColor: theme.cream },
              faceStyle,
            ]}
          >
            <Icon name="undo" size={21} strokeWidth={3.2} />
            {/* Capped like the word on a grade key. */}
            <AppText
              weight="extraBold"
              maxFontSizeMultiplier={KEY.maxFontScale}
              numberOfLines={1}
              style={{ fontSize: 17, lineHeight: 24, letterSpacing: -0.3 }}
            >
              Undo
            </AppText>
          </Animated.View>
        </Animated.View>
      </Animated.View>
      {isFirst && hasLimit ? <UndoBadge canUndo={canUndo} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  ground: { borderRadius: UNDO_KEY.radius },
  key: { height: UNDO_KEY.height + UNDO_KEY.edge },
  side: {
    ...StyleSheet.absoluteFill,
    top: UNDO_KEY.edge,
    borderRadius: UNDO_KEY.radius,
  },
  face: {
    height: UNDO_KEY.height,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: LINE * KEY.width,
    borderRadius: UNDO_KEY.radius,
  },
});
