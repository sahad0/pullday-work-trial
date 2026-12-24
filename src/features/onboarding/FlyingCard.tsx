import { memo, type ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, type AnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { AppText } from '@/components/AppText';
import { CARD_RATIO } from '@/components/BlankCard';
import { CORNER, type CardBackVariant } from '@/components/CardBack';
import { CardEdge, ThickCard, type CardColor } from '@/components/ThickCard';
import { useTheme } from '@/theme';

import type { Pose } from './frames';
import { usePose } from './usePose';

type Props = {
  at: SharedValue<number>;
  poses: Pose[];
  width: number; // The largest size it gets, so its picture is always sharp.
  back?: CardBackVariant;
  plain?: { color: CardColor; number?: number }; // a face without a picture
  plainAt?: number; // The frame where only the plain face is left, for a card with both.
  lag?: number;
  home?: Pose; // where it flies to straight from signing in
  inFront?: boolean; // of the other cards
  innerStyle?: AnimatedStyle<ViewStyle>; // a movement of its own, on top of the pose
  children?: ReactNode; // on top of the card
};

// A thick card that moves through its poses. When it has a picture and a plain face, the picture is on
// top and fades away.
export const FlyingCard = memo(function FlyingCard({ at, poses, width, back, plain, plainAt = 0, lag, home, inFront = false, innerStyle, children }: Props) {
  const poseStyle = usePose(at, poses, width, lag, home);
  const height = width / CARD_RATIO;

  return (
    <Animated.View
      style={[{ position: 'absolute', left: -width / 2, top: -height / 2, width, height, zIndex: inFront ? 1 : 0 }, poseStyle]}
    >
      <Animated.View style={innerStyle}>
        {plain && back ? (
          <TwoFaces at={at} plainAt={plainAt} plain={<PlainCard width={width} {...plain} />}>
            <ThickCard width={width} back={back} />
          </TwoFaces>
        ) : null}
        {plain && !back ? <PlainCard width={width} {...plain} /> : null}
        {back && !plain ? <ThickCard width={width} back={back} /> : null}
        {children}
      </Animated.View>
    </Animated.View>
  );
});

type TwoFacesProps = { at: SharedValue<number>; plainAt: number; plain: ReactNode; children: ReactNode };

// The picture (`children`) fades away from the plain face below it.
function TwoFaces({ at, plainAt, plain, children }: TwoFacesProps) {
  const backStyle = useAnimatedStyle(() => ({
    opacity: interpolate(at.value, [plainAt - 1, plainAt], [1, 0], 'clamp'),
  }));
  // Not there while the picture covers it, or it would show through a card that fades away.
  const plainStyle = useAnimatedStyle(() => ({ opacity: at.value <= plainAt - 1 ? 0 : 1 }));

  return (
    <>
      <Animated.View style={plainStyle}>{plain}</Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, backStyle]}>{children}</Animated.View>
    </>
  );
}

function PlainCard({ width, color, number }: { width: number; color: CardColor; number?: number }) {
  const theme = useTheme();

  return (
    <CardEdge width={width} color={color}>
      <View
        style={{
          width,
          aspectRatio: CARD_RATIO,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: width * CORNER,
          borderCurve: 'continuous',
          backgroundColor: theme[color],
        }}
      >
        {number ? (
          <AppText
            weight="extraBold"
            color={color === 'accent' ? 'onAccent' : 'textOnPrimary'}
            allowFontScaling={false}
            style={{ fontSize: width * 0.8, lineHeight: width * 1.12 }}
          >
            {number}
          </AppText>
        ) : null}
      </View>
    </CardEdge>
  );
}
