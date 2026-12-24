import { useIsFocused } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { hasLanded } from '@/features/auth/session';

const BONES_WAIT_MS = 250; // A short wait shows no placeholders at all.
const BONES_IN_MS = 300;
const BONES_OUT_MS = 350;

// What Today must know after the flight from the sign-in screen. Without that flight nothing is special.
export function useLandingState(loaded: boolean, failed: boolean) {
  const [landed, setLanded] = useState(hasLanded);
  const isFocused = useIsFocused();
  const bones = useSharedValue(landed ? 0 : 1);

  useEffect(() => {
    // The error replaced the cards. After Retry everything moves in as usual.
    // And when Today is left, the landing is over: nothing of it plays again later.
    if (failed || !isFocused) setLanded(false);
  }, [failed, isFocused]);

  useEffect(() => {
    if (loaded) bones.value = withTiming(0, { duration: BONES_OUT_MS });
    else if (!landed) bones.value = 1;
    else bones.value = withDelay(BONES_WAIT_MS, withTiming(1, { duration: BONES_IN_MS }));
  }, [bones, landed, loaded]);

  return useMemo(() => ({ landed, bones }), [landed, bones]);
}
