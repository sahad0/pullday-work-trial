import { selectionAsync } from 'expo-haptics';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type Animated from 'react-native-reanimated';
import {
  scrollTo,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

type Options = {
  index: number;
  count: number;
  rowHeight: number;
  onChange: (index: number) => void;
};

const tick = () => {
  selectionAsync();
};

// The movement of one wheel. `position` counts rows: 2.5 is halfway between the third and the fourth.
// It lives on the UI thread. React only hears about it when the wheel stands still.
export function useWheel({ index, count, rowHeight, onChange }: Options) {
  const reducedMotion = useReducedMotion();
  const ref = useAnimatedRef<Animated.ScrollView>();
  const position = useSharedValue(index);
  const isByFinger = useSharedValue(false); // the last movement
  const stoppedAt = useRef(index);
  const lastRowHeight = useRef(rowHeight);
  // Only where it starts. React Native jumps when this changes, so every later move is a scrollTo.
  const [start] = useState({ x: 0, y: index * rowHeight });

  const stop = (row: number) => {
    if (row === stoppedAt.current) return;
    stoppedAt.current = row;
    onChange(row);
  };

  const nearestRow = (y: number) => {
    'worklet';
    return Math.min(count - 1, Math.max(0, Math.round(y / rowHeight)));
  };

  const onScroll = useAnimatedScrollHandler({
    onBeginDrag: () => {
      isByFinger.value = true;
    },
    onScroll: ({ contentOffset }) => {
      position.value = contentOffset.y / rowHeight;
    },
    onMomentumEnd: ({ contentOffset }) => {
      scheduleOnRN(stop, nearestRow(contentOffset.y));
    },
    // Let go exactly on a row: iOS then has nothing left to move, so no momentum ends.
    onEndDrag: ({ contentOffset, velocity }) => {
      const row = nearestRow(contentOffset.y);
      if (!velocity?.y && Math.abs(contentOffset.y - row * rowHeight) < 1) scheduleOnRN(stop, row);
    },
  });

  // A light tick for each row that passes the middle.
  useAnimatedReaction(
    () => nearestRow(position.value * rowHeight),
    (row, before) => {
      if (before !== null && row !== before) scheduleOnRN(tick);
    },
  );

  // Changed by a tap or by the screen reader, not by scrolling: the wheel slides there. When the rows get
  // another height, because of the text size of the phone, it jumps to the same row.
  useEffect(() => {
    const isResized = rowHeight !== lastRowHeight.current;
    if (index === stoppedAt.current && !isResized) return;
    stoppedAt.current = index;
    lastRowHeight.current = rowHeight;
    scheduleOnUI(() => {
      'worklet';
      isByFinger.value = false;
      scrollTo(ref, 0, index * rowHeight, !isResized && !reducedMotion);
    });
  }, [index, rowHeight, reducedMotion, ref, isByFinger]);

  // Closed while the wheel still moves: the row in the middle counts. Not while it slides to a tapped row,
  // because that one is already saved.
  const stopNow = useEffectEvent(() => {
    if (isByFinger.value) stop(nearestRow(position.value * rowHeight));
  });
  useEffect(() => () => stopNow(), []);

  return { ref, position, start, onScroll };
}
