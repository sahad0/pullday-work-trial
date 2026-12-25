import { useIsFocused } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { getUser, hasLanded } from '@/features/auth/session';

import { expectedDay } from './useDaily';

const BONES_WAIT_MS = 250; // A short wait shows no placeholders at all.
const BONES_IN_MS = 300;
const BONES_OUT_MS = 350;
const COVERED_MS = 1500; // Then the real poster has covered the soft one, see SlideUp.

// After the flight the soft poster is only there for a missed day, see TodayLoading.
function startsSoft(landed: boolean, loaded: boolean) {
  const user = getUser();
  return landed ? user !== undefined && expectedDay(user) === 'missed' : !loaded;
}

// What Today must know after the flight from the sign-in screen. Without that flight nothing is special.
export function useLandingState(loaded: boolean, failed: boolean) {
  const [landed, setLanded] = useState(hasLanded);
  const [isAfterSoft, setIsAfterSoft] = useState(() => startsSoft(landed, loaded));
  const isFocused = useIsFocused();
  const bones = useSharedValue(landed ? 0 : 1);

  // The error replaced the cards. After Retry everything moves in as usual.
  // And when Today is left, the landing is over: nothing of it plays again later.
  if (landed && (failed || !isFocused)) setLanded(false);
  if (!isAfterSoft && !landed && !loaded && !failed) setIsAfterSoft(true);

  useEffect(() => {
    if (loaded) bones.value = withTiming(0, { duration: BONES_OUT_MS });
    else if (!landed) bones.value = 1;
    else bones.value = withDelay(BONES_WAIT_MS, withTiming(1, { duration: BONES_IN_MS }));
  }, [bones, landed, loaded]);

  useEffect(() => {
    if (!loaded || !isAfterSoft) return;
    const timer = setTimeout(() => setIsAfterSoft(false), COVERED_MS);
    return () => clearTimeout(timer);
  }, [loaded, isAfterSoft]);

  return useMemo(() => ({ landed, bones, isAfterSoft }), [landed, bones, isAfterSoft]);
}
