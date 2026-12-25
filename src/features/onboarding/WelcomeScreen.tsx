import { useEffect, useEffectEvent } from 'react';
import { Keyboard, Platform, Pressable, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { interpolate, useAnimatedStyle } from 'react-native-reanimated';

import { AppText } from '@/components/AppText';
import { devMenuHold } from '@/features/dev-menu/devMenuHold';
import { useTheme } from '@/theme';

import { FRAME } from './frames';
import { Picture } from './Picture';
import { SignInPanel } from './SignInPanel';
import { SkipButton } from './SkipButton';
import { TodayCopy } from './TodayCopy';
import { useFilm } from './useFilm';
import { useHome } from './useHome';
import { PICTURE, usePageFit } from './usePageFit';
import { useSwipe } from './useSwipe';
import { useTodayTitle } from './useTodayTitle';

// For a screen reader, because it cannot see the picture. One for each step.
const SPOKEN = [
  'Pullday',
  'Every day you get 8 cards. Guess how rare each one is.',
  'Swipe left for common, up for holo, right for rare. When you play, there are buttons for this too.',
  'Finish all 8 to win a new card, even with wrong guesses. Come back every day to keep your streak.',
];

// Signing in and the introduction are one screen, so the picture can change without a break.
export default function WelcomeScreen() {
  const theme = useTheme();
  const film = useFilm();
  const { step, at, veil } = film;
  const fit = usePageFit(at);
  const swipe = useSwipe({
    at,
    active: step === 2,
    pageScale: fit.scale,
    onSwiped: film.nextAfterSwipe,
  });
  const title = useTodayTitle(fit.toPage);
  const { entering, flyToToday } = film;
  const home = useHome(entering, fit.toPage);

  // Signed in, and the introduction is already done.
  const startFlight = useEffectEvent(flyToToday);
  useEffect(() => {
    if (home.ready) startFlight();
  }, [home.ready]);

  const signingIn = step === 0;
  const veilStyle = useAnimatedStyle(() => ({ opacity: veil.value }));
  const skipStyle = useAnimatedStyle(() => {
    const frames = [FRAME.eight - 0.5, FRAME.eight, FRAME.win, FRAME.win + 0.5];
    const shown = interpolate(at.value, frames, [0, 1, 1, 0], 'clamp');
    return { opacity: shown, pointerEvents: shown > 0 ? 'auto' : 'none' };
  });
  const titleStyle = useAnimatedStyle(() => {
    const frames = [FRAME.home, FRAME.home + 0.5, FRAME.today - 0.5, FRAME.today];
    const shown = interpolate(at.value, frames, [1, 0, 0, 1], 'clamp');
    return { opacity: shown, transform: [{ translateX: (shown - 1) * 40 }] };
  });

  return (
    <View
      testID={signingIn ? undefined : 'onboarding-screen'}
      style={{ flex: 1, backgroundColor: theme.background }}
    >
      {/* Fades as one flat picture. Otherwise what lies behind a card shows through it. */}
      <Animated.View
        needsOffscreenAlphaCompositing
        pointerEvents={entering ? 'none' : 'auto'}
        style={[{ flex: 1 }, veilStyle]}
      >
        <GestureDetector gesture={swipe.gesture}>
          <Pressable
            // Tapping next to the form closes the keyboard.
            onPress={signingIn ? () => Keyboard.dismiss() : undefined}
            focusable={false}
            // On Android the label is enough. With `accessible` it also takes the focus of a real keyboard,
            // and then Android darkens the whole screen.
            accessible={Platform.OS === 'ios'}
            importantForAccessibility="yes"
            accessibilityRole="header"
            accessibilityLabel={SPOKEN[step]}
            accessibilityLiveRegion="polite"
            style={{ flex: 1 }}
          >
            <View importantForAccessibility="no-hide-descendants" style={fit.page}>
              <Animated.View style={fit.pictureStyle}>
                <Picture
                  at={at}
                  winning={step === 3}
                  swipe={swipe}
                  dayInTitle={title.day}
                  home={home}
                />
                {signingIn ? (
                  <Pressable {...devMenuHold} style={{ position: 'absolute', ...PICTURE }} />
                ) : null}
              </Animated.View>
            </View>
            <Animated.View
              importantForAccessibility="no-hide-descendants"
              style={[{ position: 'absolute', left: title.left, top: title.top }, titleStyle]}
            >
              <AppText variant="hero">To</AppText>
            </Animated.View>
            {/* Never visible. Only to measure where "day" is in the title of Today. */}
            <View
              importantForAccessibility="no-hide-descendants"
              style={{ position: 'absolute', alignItems: 'flex-start', opacity: 0 }}
            >
              <AppText variant="hero" onLayout={title.onTitleLayout}>
                Today
              </AppText>
              <AppText variant="hero" onLayout={title.onDayLayout}>
                day
              </AppText>
            </View>
          </Pressable>
        </GestureDetector>

        <SignInPanel
          at={at}
          step={step}
          bottom={fit.formBottom}
          style={fit.formStyle}
          onLayout={fit.onFormLayout}
          onNext={film.next}
        />

        {signingIn ? null : (
          <Animated.View style={[{ position: 'absolute', right: 0, top: fit.skipTop }, skipStyle]}>
            <SkipButton onPress={film.skip} />
          </Animated.View>
        )}

        {home.user ? (
          <TodayCopy
            shown={film.todayCopy}
            me={home.user}
            onLayout={home.onLayout}
            onArtLayout={home.onArtLayout}
          />
        ) : null}
      </Animated.View>
    </View>
  );
}
