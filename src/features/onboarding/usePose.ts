import { useMemo } from 'react';
import { interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { FRAME, FRAMES, type Pose } from './frames';

// Moves an element through its poses. It is drawn once, `drawnSize` large, and then only moved, turned,
// scaled and faded. With `lag` it stays a little behind between two frames, and still arrives on time.
// Not before the "between" frame: there the six extra cards must stay hidden behind the other two.
// `home` is the pose of the first frame. Most elements are not in that picture, and stay as when signing in.
export function usePose(
  at: SharedValue<number>,
  steps: Pose[],
  drawnSize: number,
  lag = 0,
  home = steps[0],
) {
  // Kept, because new lists would start the movement again on every render.
  const { x, y, size, rotate, opacity } = useMemo(() => {
    const poses = [home, ...steps];
    return {
      x: poses.map((pose) => pose.x),
      y: poses.map((pose) => pose.y),
      size: poses.map((pose) => pose.size / drawnSize),
      rotate: poses.map((pose) => pose.rotate ?? 0),
      opacity: poses.map((pose) => pose.opacity ?? 1),
    };
  }, [steps, drawnSize, home]);

  return useAnimatedStyle(() => {
    const late = at.value > FRAME.between ? lag * Math.sin(Math.PI * (at.value % 1)) : 0;
    const time = at.value - late;
    const now = (values: number[]) => interpolate(time, FRAMES, values, 'clamp');
    return {
      opacity: now(opacity),
      transform: [
        { translateX: now(x) },
        { translateY: now(y) },
        { rotate: `${now(rotate)}deg` },
        { scale: now(size) },
      ],
    };
  });
}

// Visible around one frame: fades in from `start` to `frame`, and is gone at `end`.
export function useFade(at: SharedValue<number>, start: number, frame: number, end: number) {
  return useAnimatedStyle(() => ({
    opacity: interpolate(at.value, [start, frame, end], [0, 1, 0], 'clamp'),
  }));
}
