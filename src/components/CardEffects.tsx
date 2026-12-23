import type { ComponentType } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import type { Rarity } from '@/api/contract';
import { useTheme, type ColorName } from '@/theme';

import { RARITY_EFFECTS, type SpecialLayer } from './rarityEffects';

type LayerProps = {
  width: number;
  lean: SharedValue<number>; // how far the card leans: -1 is left and 1 is right
};

// Add the layer of a new special effect here.
const SPECIAL_LAYERS: Record<SpecialLayer, ComponentType<LayerProps>> = { foil: Foil };

type Props = LayerProps & {
  rarity: Rarity;
  sheen: SharedValue<number>;
  outline?: SharedValue<number>; // only for a card that is new
};

// The light on the front of the card. It is cut off at the edge of the card.
export function CardEffects({ rarity, width, lean, sheen, outline }: Props) {
  const { accent, special } = RARITY_EFFECTS[rarity];
  const Special = special && SPECIAL_LAYERS[special];

  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { overflow: 'hidden', borderRadius: width * 0.04 }]}
    >
      {Special ? <Special width={width} lean={lean} /> : null}
      <Sheen width={width} lean={lean} passes={sheen} />
      {outline ? <Outline width={width} color={accent} progress={outline} /> : null}
    </View>
  );
}

const SLANTED = { position: 'absolute', top: '-20%', bottom: '-20%' } as const;

// A band of light. It passes over the new card, and later it follows the finger. In `passes` every
// whole number is one move across the card.
function Sheen({ width, lean, passes }: LayerProps & { passes: SharedValue<number> }) {
  const white = useTheme().textOnPrimary;
  const style = useAnimatedStyle(() => {
    const pass = passes.value % 1;
    const place = pass > 0 ? pass * 2.6 - 1.3 : lean.value * 0.6;
    return {
      opacity: pass > 0 ? Math.sin(pass * Math.PI) : Math.min(1, Math.abs(lean.value) * 1.5),
      transform: [{ translateX: place * width }, { rotate: '20deg' }],
    };
  });

  return (
    <Animated.View
      style={[
        SLANTED,
        {
          left: '25%',
          width: '50%',
          backgroundImage: `linear-gradient(90deg, ${white}00, ${white}8C, ${white}00)`,
        },
        style,
      ]}
    />
  );
}

// Three bands of colour, like on a real foil card. They move over the picture when the card leans, and
// almost disappear when it is level.
function Foil({ width, lean }: LayerProps) {
  const { accent, mint, violet } = useTheme();
  const style = useAnimatedStyle(() => ({
    opacity: 0.25 + 0.75 * Math.min(1, Math.abs(lean.value) * 1.4),
    transform: [{ translateX: lean.value * width * 0.7 }, { rotate: '20deg' }],
  }));
  const bands = [accent, mint, violet].map((color) => `${color}00, ${color}80, ${color}00`).join(', ');

  return (
    <Animated.View
      style={[SLANTED, { left: '-25%', width: '150%', backgroundImage: `linear-gradient(90deg, ${bands})` }, style]}
    />
  );
}

// The edge of the card, that lights up and goes out once while `progress` goes from 0 to 1.
function Outline({ width, color, progress }: { width: number; color: ColorName; progress: SharedValue<number> }) {
  const theme = useTheme();
  const style = useAnimatedStyle(() => ({ opacity: Math.sin(progress.value * Math.PI) }));

  return (
    <Animated.View
      style={[
        StyleSheet.absoluteFill,
        { borderWidth: width * 0.014, borderRadius: width * 0.04, borderColor: theme[color] },
        style,
      ]}
    />
  );
}
