import type { ComponentType, ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import { RARITIES, useTheme, type ColorName } from '@/theme';
import { GIANT_BASELINE, GIANT_LINE, GIANT_OVERFLOW, GIANT_SPACING } from '@/utils/giantText';

import { AppText } from './AppText';
import { CARD_RATIO } from './BlankCard';
import { LogoMark } from './Logo';
import { Sparkle } from './Shapes';

export type CardBackVariant =
  'logo' | 'sparkle' | 'gold' | 'allYours' | 'goldStar' | 'violetStar' | 'common' | 'rare' | 'holo';

// The shapes are parts of the card's width. Some are larger than the card, and its edge crops them.
type ArtProps = { width: number };

const { common, rare, holo } = RARITIES;

export const LINE = 0.012; // the thin line around a pale card, as a part of its width
export const CORNER = 0.1; // the round corner of a drawn card, the same way

// The violet and the gold cards belong to the brand, on sign-in, the introduction and Today. They never take
// the colours of a rarity, also when those change.
const VARIANTS: Record<
  CardBackVariant,
  { color: ColorName; edge: ColorName; line?: ColorName; Art: ComponentType<ArtProps> }
> = {
  logo: { color: 'primary', edge: 'primaryEdge', Art: LogoArt },
  sparkle: { color: 'primary', edge: 'primaryEdge', Art: SparkleArt },
  gold: { color: 'accent', edge: 'accentEdge', Art: GoldArt },
  allYours: { color: 'accent', edge: 'accentEdge', Art: AllYoursArt },
  goldStar: { color: 'accent', edge: 'accentEdge', Art: GoldStarArt },
  violetStar: { color: 'primary', edge: 'primaryEdge', Art: VioletStarArt },
  common: { color: common.face, edge: common.edge, line: common.line, Art: CommonArt },
  rare: { color: rare.face, edge: rare.edge, Art: RareArt },
  holo: { color: holo.face, edge: holo.edge, Art: HoloArt },
};

// A won card that is not revealed yet. The same for every rarity, so only the turn shows what the card is.
export const WAITING_BACK = 'logo';

export const backEdge = (variant: CardBackVariant) => VARIANTS[variant].edge;

// A card face down: as big as a real one, so the two can be the sides of one card.
export function CardBack({ width, variant = 'logo' }: ArtProps & { variant?: CardBackVariant }) {
  const theme = useTheme();
  const { color, line, Art } = VARIANTS[variant];

  return (
    <View
      style={{
        width,
        aspectRatio: CARD_RATIO,
        overflow: 'hidden',
        borderRadius: width * CORNER,
        borderCurve: 'continuous',
        backgroundColor: theme[color],
      }}
    >
      <Art width={width} />
      {line ? (
        <View
          style={[
            StyleSheet.absoluteFill,
            { borderWidth: width * LINE, borderRadius: width * CORNER, borderColor: theme[line] },
          ]}
        />
      ) : null}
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
  return <StarArt width={width} circle="primaryTint" logo="textOnPrimary" star="accent" />;
}

function CommonArt({ width }: ArtProps) {
  return <StarArt width={width} circle={common.shine} logo={common.mark} star={common.mark} />;
}

function RareArt({ width }: ArtProps) {
  return <StarArt width={width} circle={rare.shine} logo={rare.mark} star={rare.mark} />;
}

function StarArt({
  width,
  circle,
  logo,
  star,
}: ArtProps & { circle: ColorName; logo: ColorName; star: ColorName }) {
  return (
    <>
      <Circle size={width * 1.15} left={width * -0.42} top={width * -0.5} color={circle} />
      <At left={width * 0.1} top={width * 0.1}>
        <LogoMark width={width * 0.2} color={logo} />
      </At>
      <At left={width * 0.34} top={width * 0.8}>
        <Sparkle width={width * 0.96} color={star} />
      </At>
    </>
  );
}

function GoldArt({ width }: ArtProps) {
  return <WordArt width={width} circle="accentTint" mark="primary" />;
}

function HoloArt({ width }: ArtProps) {
  return <WordArt width={width} circle={holo.shine} mark={holo.mark} />;
}

function WordArt({ width, circle, mark }: ArtProps & { circle: ColorName; mark: ColorName }) {
  return (
    <>
      <Circle size={width * 1.2} left={width * 0.45} top={width * -0.55} color={circle} />
      <At left={width * 0.1} top={width * 0.08}>
        {/* Part of the picture, so it does not grow with the font size of the phone. */}
        <AppText
          variant="subhead"
          color={mark}
          allowFontScaling={false}
          style={{ fontSize: width * 0.12, lineHeight: width * 0.17 }}
        >
          pullday.
        </AppText>
      </At>
      <At left={width * -0.02} top={width * 0.5} transform={[{ rotate: '12deg' }]}>
        <Sparkle width={width * 1.3} color={mark} />
      </At>
    </>
  );
}

// In place of a won card, for a user who owns every card.
function AllYoursArt({ width }: ArtProps) {
  return (
    <>
      <GoldStarArt width={width} />
      <BigWord
        color="onAccent"
        text="all"
        size={width * 0.4}
        left={width * 0.09}
        baseline={width * 0.4}
      />
      <BigWord
        color="onAccent"
        text="yours"
        size={width * 0.285}
        left={width * 0.09}
        baseline={width * 0.68}
      />
    </>
  );
}

// A small star in the corner, with room for words above it.
function GoldStarArt({ width }: ArtProps) {
  return <CornerStarArt width={width} circle="accentTint" star="primary" />;
}

function VioletStarArt({ width }: ArtProps) {
  return <CornerStarArt width={width} circle="primaryTint" star="accent" />;
}

function CornerStarArt({ width, circle, star }: ArtProps & { circle: ColorName; star: ColorName }) {
  return (
    <>
      <Circle size={width * 1.2} left={width * 0.45} top={width * -0.55} color={circle} />
      <At left={width * 0.4} top={width * 0.95} transform={[{ rotate: '12deg' }]}>
        <Sparkle width={width * 0.8} color={star} />
      </At>
    </>
  );
}

type BigWordProps = {
  text: string;
  size: number;
  left: number;
  baseline: number;
  color: ColorName;
};

// A word on a drawn card. It stands on the line `baseline`.
export function BigWord({ text, size, left, baseline, color }: BigWordProps) {
  return (
    <At left={left} top={baseline - GIANT_BASELINE * size}>
      <AppText
        weight="extraBold"
        color={color}
        allowFontScaling={false}
        style={{
          fontSize: size,
          lineHeight: GIANT_LINE * size,
          letterSpacing: GIANT_SPACING * size,
          overflow: GIANT_OVERFLOW,
        }}
      >
        {text}
      </AppText>
    </At>
  );
}

type AtProps = {
  left: number;
  top: number;
  transform?: ViewStyle['transform'];
  children: ReactNode;
};

function At({ children, ...place }: AtProps) {
  return <View style={[styles.at, place]}>{children}</View>;
}

function Circle({
  size,
  left,
  top,
  color,
}: {
  size: number;
  left: number;
  top: number;
  color: ColorName;
}) {
  const theme = useTheme();

  return (
    <View
      style={[
        styles.at,
        {
          left,
          top,
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: theme[color],
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({ at: { position: 'absolute' } });
