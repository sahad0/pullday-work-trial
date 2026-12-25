import { useMemo } from 'react';
import Animated, { type SharedValue } from 'react-native-reanimated';

import { AppText } from '@/components/AppText';
import type { CardBackVariant } from '@/components/CardBack';
import { Flame } from '@/components/Flame';

import { FlyingCard } from './FlyingCard';
import {
  day,
  DOT,
  DOT_HOME,
  doneMark,
  EIGHT,
  extraCard,
  FIRST_WIN,
  FLAME,
  FRAME,
  GOLD,
  MARK,
  PU,
  PU_HOME,
  THIRD_WIN,
  VIOLET,
  type Pose,
} from './frames';
import { Hand } from './Hand';
import { useFade, usePose } from './usePose';
import type { useSwipe } from './useSwipe';
import { WayList } from './WayList';
import { Word } from './Word';

// Cards 3 to 8 of the grid. The first two are the violet and the gold card.
const EXTRA_BACKS: CardBackVariant[] = ['logo', 'sparkle', 'gold', 'logo', 'sparkle', 'gold'];
// Made once: a new list or object would start every movement on the screen again.
const EXTRAS = EXTRA_BACKS.map((back, index) => ({
  back,
  poses: extraCard(index + 2),
  lag: 0.03 * index,
}));
const DONE_MARKS = [doneMark(0), doneMark(1)];
const EMPTY_FACE = { color: 'border' } as const;
const FACE_1 = { color: 'primary', number: 1 } as const;
const FACE_2 = { color: 'accent', number: 2 } as const;
const FACE_3 = { color: 'primary', number: 3 } as const;

// The fingertip, on the violet card.
const HAND_PLACE = { position: 'absolute', left: 155, top: 284 } as const;

type Props = {
  at: SharedValue<number>;
  winning: boolean; // the step with the flame
  swipe: ReturnType<typeof useSwipe>;
  dayInTitle: Pose; // where "day" stands in the title of the Today screen
  home: { violet: Pose; gold: Pose }; // the places of the two cards on that screen
};

// Everything that is drawn, from back to front. Nothing here is a page of its own: all of it is always
// there, and `at` decides where.
export function Picture({ at, winning, swipe, dayInTitle, home }: Props) {
  const puStyle = usePose(at, PU, 158, 0, PU_HOME);
  const dayPoses = useMemo(() => day(dayInTitle), [dayInTitle]);
  const dayStyle = usePose(at, dayPoses, 158, 0, dayInTitle);
  const dotStyle = usePose(at, DOT, 158, 0, DOT_HOME);
  const eightStyle = usePose(at, EIGHT, 104);
  const flameStyle = usePose(at, FLAME, 74);
  const winStyle = useFade(at, FRAME.win - 0.5, FRAME.win, FRAME.win + 0.4);

  return (
    <>
      <Word size={158} style={puStyle}>
        pu
      </Word>
      <Word size={158} style={dayStyle}>
        day
      </Word>
      <Word size={158} style={dotStyle} color="primary">
        .
      </Word>
      <Word size={104} style={eightStyle}>
        8 a
      </Word>
      <WayList at={at} x={swipe.x} y={swipe.y} />
      <Animated.View style={[{ position: 'absolute', left: 28, top: 628, width: 370 }, winStyle]}>
        <AppText
          weight="extraBold"
          maxFontSizeMultiplier={1.25}
          textBreakStrategy="balanced"
          style={{ fontSize: 36, lineHeight: 46, letterSpacing: -1 }}
        >
          Win one every day
        </AppText>
      </Animated.View>
      <Animated.View style={[{ position: 'absolute', left: -37, top: -44 }, flameStyle]}>
        <Flame size={74} lit={winning} />
      </Animated.View>

      {EXTRAS.map(({ back, poses, lag }, index) => (
        <FlyingCard
          key={index}
          at={at}
          poses={poses}
          width={82}
          back={back}
          plain={EMPTY_FACE}
          plainAt={FRAME.swipe}
          lag={lag}
        />
      ))}
      <FlyingCard at={at} poses={DONE_MARKS[0]} width={MARK.size} back="sparkle" />
      <FlyingCard at={at} poses={DONE_MARKS[1]} width={MARK.size} back="gold" />

      <FlyingCard at={at} poses={FIRST_WIN} width={128} plain={FACE_1} />
      <FlyingCard
        at={at}
        poses={GOLD}
        home={home.gold}
        width={216}
        back="gold"
        plain={FACE_2}
        plainAt={FRAME.win}
      />
      <FlyingCard at={at} poses={THIRD_WIN} width={166} plain={FACE_3} />

      <FlyingCard
        at={at}
        poses={VIOLET}
        home={home.violet}
        width={232}
        back="sparkle"
        innerStyle={swipe.cardStyle}
      >
        <Animated.View style={[HAND_PLACE, swipe.handStyle]}>
          <Hand />
        </Animated.View>
      </FlyingCard>
    </>
  );
}
