import { useLayoutEffect, useState } from 'react';

// The eye of a password field: is the text hidden, and which keyboard goes with it.
export function usePasswordEye(secure: boolean) {
  const [hidden, setHidden] = useState(secure);
  const [shownKeyboard, setShownKeyboard] = useState(false);

  // A shown password keeps the password keyboard of Android. The normal one is lower, so the form would jump,
  // and it shows the password as a suggestion.
  // Set just after `hidden`, before anything is drawn. If both change in one render, React Native on Android
  // sets the keyboard first, and then `secureTextEntry` undoes it.
  useLayoutEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setShownKeyboard(secure && !hidden);
  }, [secure, hidden]);

  return {
    hidden,
    toggle: () => setHidden(!hidden),
    keyboardType: shownKeyboard ? ('visible-password' as const) : undefined,
  };
}
