import { useImperativeHandle, type ComponentRef, type Ref } from 'react';
import type { ScrollView, ScrollViewProps } from 'react-native';
import Animated, {
  useAnimatedRef,
  useScrollOffset,
  type SharedValue,
} from 'react-native-reanimated';

type Instance = ComponentRef<typeof ScrollView>;
type Props = Omit<ScrollViewProps, 'ref'> & { ref?: Ref<Instance>; scrollY: SharedValue<number> };

// The scroll view inside FlashList. It also writes how far it is scrolled into `scrollY`, on the UI thread.
export function ListScroll({ ref, scrollY, ...props }: Props) {
  const scrollView = useAnimatedRef<Instance>();
  useImperativeHandle(ref, () => scrollView.current as Instance);
  useScrollOffset(scrollView, scrollY);

  return <Animated.ScrollView {...props} ref={scrollView} />;
}
