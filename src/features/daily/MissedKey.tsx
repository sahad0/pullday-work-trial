import { StyleSheet, View } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';

import { useTheme } from '@/theme';

import { KEY } from './keyLook';
import { KeyLabel } from './KeyLabel';
import { MISSED } from './missed';
import { ShownAtRest } from './ShownAtRest';

const DASHES = 3.4;

// The key of a wrong guess: flat on the ground, like a missed day. GradeKey hides the thick
// key while this one is there.
export function MissedKey({ label, atRest }: { label: string; atRest: SharedValue<number> }) {
  const theme = useTheme();

  return (
    <ShownAtRest
      atRest={atRest}
      style={[StyleSheet.absoluteFill, { top: KEY.lift, paddingTop: KEY.edge }]}
    >
      <View style={[styles.flat, { borderStyle: MISSED.border, borderColor: theme[MISSED.color] }]}>
        <KeyLabel icon="close" big label={label} color="textPrimary" labelColor={MISSED.color} />
      </View>
    </ShownAtRest>
  );
}

const styles = StyleSheet.create({
  flat: {
    height: KEY.height,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: KEY.radius,
    borderWidth: DASHES,
  },
});
