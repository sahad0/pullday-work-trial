import { useLayoutEffect, useRef, useState } from 'react';
import type { HostInstance, LayoutChangeEvent } from 'react-native';

// The height a view gets, because what is above it grows with the font size. 0 until it is known.
export function useMeasuredHeight() {
  const ref = useRef<HostInstance>(null);
  const [height, setHeight] = useState(0);

  // Before the first picture, so what is drawn with this height is never missing for a moment.
  useLayoutEffect(() => {
    ref.current?.measure((_x, _y, _width, measured) => setHeight(measured));
  }, []);

  const onLayout = (event: LayoutChangeEvent) => setHeight(event.nativeEvent.layout.height);
  return [ref, height, onLayout] as const;
}
