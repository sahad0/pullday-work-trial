import type { ReactNode } from 'react';
import { View, type ViewStyle } from 'react-native';

import { PosterSheet, type PosterColor } from '@/features/daily/PosterSheet';

type Props = {
  color: PosterColor;
  edge: number; // the top edge of the sheet, in the middle of the screen
  up: number; // how far this one lies over the one before it
  style?: ViewStyle;
  testID?: string;
  children: ReactNode;
};

// One part of the page: a tilted sheet that lies over the end of the part before it. The free corner above its
// slope lets touches through.
export function Section({ color, edge, up, style, testID, children }: Props) {
  return (
    <View
      testID={testID}
      pointerEvents="box-none"
      style={[{ marginTop: -up, overflow: 'hidden' }, style]}
    >
      <PosterSheet color={color} edge={edge} />
      {children}
    </View>
  );
}
