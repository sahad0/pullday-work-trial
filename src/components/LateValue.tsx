import { useState, type ReactNode } from 'react';
import { View, type ViewStyle } from 'react-native';

import { FadeUp } from './FadeUp';

type Props = {
  children: ReactNode; // null while the value is loading
  waiting: ReactNode; // what stands in its place until then, just as large
  style?: ViewStyle;
};

// The place of a value from the server. A value that is there at once is simply there, and a late one fades in.
export function LateValue({ children, waiting, style }: Props) {
  const [isLate] = useState(children === null);

  if (children === null) return <View style={style}>{waiting}</View>;
  if (!isLate) return <View style={style}>{children}</View>;
  return (
    <FadeUp delay={0} rise={0} style={style}>
      {children}
    </FadeUp>
  );
}
