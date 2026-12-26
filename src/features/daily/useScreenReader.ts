import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

// Is a screen reader on? It can also be turned on or off while the app is open.
export function useScreenReader() {
  const [isOn, setIsOn] = useState(false);

  useEffect(() => {
    void AccessibilityInfo.isScreenReaderEnabled().then(setIsOn);
    const listener = AccessibilityInfo.addEventListener('screenReaderChanged', setIsOn);
    return () => listener.remove();
  }, []);
  return isOn;
}
