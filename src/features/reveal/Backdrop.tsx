import { StyleSheet, View } from 'react-native';

import { Blob, Burst } from '@/components/Shapes';

// The still shapes behind the card, like behind the cards of the login screen. The sizes are for a
// screen 412 wide, times `unit`.
export function Backdrop({ unit }: { unit: number }) {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
      <Blob width={400 * unit} height={330 * unit} />
      <View style={{ position: 'absolute', transform: [{ translateX: 162 * unit }, { translateY: -178 * unit }] }}>
        <Burst width={72 * unit} />
      </View>
    </View>
  );
}
