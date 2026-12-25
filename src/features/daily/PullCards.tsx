import { StyleSheet, View } from 'react-native';

import { pairPlaces, type PullLayout } from './pullLayout';
import { TiltedCard } from './TiltedCard';

// The gold and the violet card on the yellow poster, the same two as on the sign-in screen.
export function PullCards({ layout, still }: { layout: PullLayout; still: boolean }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, { alignItems: 'center' }]}
    >
      {pairPlaces(layout).map((place, index) => (
        <TiltedCard key={place.back} {...place} still={still} order={index} />
      ))}
    </View>
  );
}
