import { View } from 'react-native';

import { MIN_HEIGHT } from './pullLayout';
import { SoftArt } from './SoftArt';
import { useMeasuredHeight } from './useMeasuredHeight';

// While Today loads: an empty poster in the place of the yellow one, which then slides up over it (see Poster).
export function SoftPoster() {
  const [ref, height, onLayout] = useMeasuredHeight();

  return (
    <View
      ref={ref}
      onLayout={onLayout}
      accessible
      accessibilityLabel="Loading"
      accessibilityState={{ busy: true }}
      style={{ flex: 1, minHeight: MIN_HEIGHT, overflow: 'hidden' }}
    >
      {height > 0 ? <SoftArt height={height} /> : null}
    </View>
  );
}
