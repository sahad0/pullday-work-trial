import { createContext, useContext } from 'react';
import type { SharedValue } from 'react-native-reanimated';

// The user just signed in. The title, the two cards and the number of the streak flew to their places, so
// only the rest of Today still has to arrive. It is over when Today is left for the first time.
type Landing = {
  landed: boolean;
  bones: SharedValue<number>; // The opacity of the placeholders.
  isAfterSoft: boolean; // The soft poster was here, and the real one slides up over it.
};

const LandingContext = createContext<Landing | null>(null);
export const LandingProvider = LandingContext.Provider;
export const useLanding = () => useContext(LandingContext);
