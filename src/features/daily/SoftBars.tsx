import { useWindowDimensions, View } from 'react-native';

import type { ColorName } from '@/theme';
import { giantWidth } from '@/utils/giantText';

import { BoneBar } from './Bone';
import { POSTER_TILT } from './posterLayout';
import { pullLines, type PullLayout } from './pullLayout';

// The bars are as large as these words. The real ones are not known yet.
const WORDS = {
  intro: 'your',
  first: 'daily',
  second: 'pull',
  text: '8 cards. 1 new collectible.',
};
const BELOW = 0.85; // where a BoneBar ends, and the words stand

// Placeholders for the giant words of the yellow poster, in the same places.
export function SoftBars({ layout, color }: { layout: PullLayout; color: ColorName }) {
  const { fontScale } = useWindowDimensions();
  const { title, text } = pullLines(layout, WORDS, 'pair', fontScale);

  return [...title, text].map(({ text: word, size, x, y }) => (
    <View
      key={word}
      style={{
        position: 'absolute',
        left: x,
        top: y - BELOW * size,
        width: giantWidth(word) * size,
        height: size,
        transformOrigin: [0, BELOW * size, 0],
        transform: [{ rotate: `${POSTER_TILT}deg` }],
      }}
    >
      <BoneBar color={color} />
    </View>
  ));
}
