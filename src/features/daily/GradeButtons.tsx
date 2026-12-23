import { View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import type { Rarity } from '@/api/contract';
import { AppText } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import { PressableScale } from '@/components/PressableScale';
import { RARITIES, spacing, useTheme } from '@/theme';
import { scale } from '@/utils/scale';

import { GRADES, type Grade } from './rarity';
import { strengthOf } from './swipeRules';

const RADIUS = scale(28);

type Props = {
  x: SharedValue<number>;
  y: SharedValue<number>;
  disabled: boolean;
  onGrade: (guess: Rarity) => void;
};

export function GradeButtons({ onGrade, ...rest }: Props) {
  return (
    <View
      style={{
        flexDirection: 'row',
        gap: scale(9),
        marginTop: spacing.sm,
        marginBottom: scale(18),
        paddingHorizontal: scale(20),
      }}
    >
      {GRADES.map((grade) => (
        <GradeButton key={grade.rarity} grade={grade} onPress={() => onGrade(grade.rarity)} {...rest} />
      ))}
    </View>
  );
}

type ButtonProps = Omit<Props, 'onGrade'> & { grade: Grade; onPress: () => void };

function GradeButton({ grade, x, y, disabled, onPress }: ButtonProps) {
  const theme = useTheme();
  const { rarity, arrow, button } = grade;
  const { label } = RARITIES[rarity];
  // The ring shows which button the dragged card stands for.
  const ringStyle = useAnimatedStyle(() => ({ opacity: strengthOf(rarity, x.value, y.value) }));

  return (
    <View style={{ flex: 1 }}>
      <PressableScale
        testID={`grade-${rarity}`}
        onPress={onPress}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={`Grade as ${label}`}
        accessibilityState={{ disabled }}
        style={() => ({
          minHeight: scale(99),
          alignItems: 'center',
          justifyContent: 'center',
          padding: spacing.sm,
          borderRadius: RADIUS,
          borderCurve: 'continuous',
          backgroundColor: theme[disabled ? 'surfaceMuted' : button],
        })}
      >
        <View style={{ alignItems: 'center', gap: spacing.xs, opacity: disabled ? 0.45 : 1 }}>
          <Icon name={arrow} size={31} strokeWidth={2.2} />
          {/* Three words share one row, so they grow little, and shrink before they would break. */}
          <AppText
            variant="large"
            weight="extraBold"
            maxFontSizeMultiplier={1.1}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {label}
          </AppText>
        </View>
        <Animated.View
          style={[
            {
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: 0,
              right: 0,
              borderWidth: 4,
              borderRadius: RADIUS,
              borderCurve: 'continuous',
              borderColor: theme.primary,
            },
            ringStyle,
          ]}
        />
      </PressableScale>
    </View>
  );
}
