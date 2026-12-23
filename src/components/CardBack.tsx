import type { ComponentType, ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import { useTheme, type ColorName } from '@/theme';

import { AppText } from './AppText';
import { CARD_RATIO } from './BlankCard';
import { LogoMark } from './Logo';
import { Sparkle } from './Shapes';

export type CardBackVariant = 'logo' | 'sparkle' | 'gold';

// The shapes are parts of the card's width. Some are larger than the card, and its edge crops them.
type ArtProps = { width: number };

const VARIANTS: Record<CardBackVariant, { color: ColorName; Art: ComponentType<ArtProps> }> = {
  logo: { color: 'primary', Art: LogoArt },
  sparkle: { color: 'primary', Art: SparkleArt },
  gold: { color: 'accent', Art: GoldArt },
};

// A card face down: as big as a real one, so the two can be the sides of one card.
export function CardBack({ width, variant = 'logo' }: ArtProps & { variant?: CardBackVariant }) {
  const theme = useTheme();
  const { color, Art } = VARIANTS[variant];

  return (
    <View
      style={{
        width,
        aspectRatio: CARD_RATIO,
        overflow: 'hidden',
        borderRadius: width * 0.1,
        borderCurve: 'continuous',
        backgroundColor: theme[color],
      }}
    >
      <Art width={width} />
    </View>
  );
}

function LogoArt({ width }: ArtProps) {
  return (
    <>
      <Circle size={width * 2.1} left={width * -0.3} top={width * 1.12} color="lavender" />
      <At left={width * 0.17} top={width * 0.4}>
        <LogoMark width={width * 0.66} color="textOnPrimary" />
      </At>
      <At left={width * 0.62} top={width * 0.24}>
        <Sparkle width={width * 0.32} color="accent" />
      </At>
    </>
  );
}

function SparkleArt({ width }: ArtProps) {
  return (
    <>
      <Circle size={width * 1.15} left={width * -0.42} top={width * -0.5} color="primaryTint" />
      <At left={width * 0.1} top={width * 0.1}>
        <LogoMark width={width * 0.2} color="textOnPrimary" />
      </At>
      <At left={width * 0.34} top={width * 0.8}>
        <Sparkle width={width * 0.96} color="accent" />
      </At>
    </>
  );
}

function GoldArt({ width }: ArtProps) {
  return (
    <>
      <Circle size={width * 1.2} left={width * 0.45} top={width * -0.55} color="accentTint" />
      <At left={width * 0.1} top={width * 0.08}>
        {/* Part of the picture, so it does not grow with the font size of the phone. */}
        <AppText
          variant="subhead"
          color="primary"
          allowFontScaling={false}
          style={{ fontSize: width * 0.12, lineHeight: width * 0.17 }}
        >
          pullday.
        </AppText>
      </At>
      <At left={width * -0.02} top={width * 0.5} transform={[{ rotate: '12deg' }]}>
        <Sparkle width={width * 1.3} color="primary" />
      </At>
    </>
  );
}

type AtProps = { left: number; top: number; transform?: ViewStyle['transform']; children: ReactNode };

function At({ children, ...place }: AtProps) {
  return <View style={[styles.at, place]}>{children}</View>;
}

function Circle({ size, left, top, color }: { size: number; left: number; top: number; color: ColorName }) {
  const theme = useTheme();

  return (
    <View
      style={[
        styles.at,
        { left, top, width: size, height: size, borderRadius: size / 2, backgroundColor: theme[color] },
      ]}
    />
  );
}

const styles = StyleSheet.create({ at: { position: 'absolute' } });
