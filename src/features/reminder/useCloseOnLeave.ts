import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect } from 'react';

import { onNotificationTap } from './notifications';

// For a sheet on Today. `close` must stay the same function between renders.
export function useCloseOnLeave(close: () => void) {
  // Another screen comes in front: without this the sheet would be open again on the way back.
  useFocusEffect(useCallback(() => close, [close]));
  // A tapped reminder goes to Today. When Today is already there, only this closes the sheet.
  useEffect(() => onNotificationTap(close), [close]);
}
