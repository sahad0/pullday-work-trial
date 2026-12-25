import { StyleSheet, useWindowDimensions } from 'react-native';

import { Arrive } from './Arrive';
import { PosterWords } from './PosterWords';
import { pullLines, type PullLayout, type PullWords } from './pullLayout';

type Props = { layout: PullLayout; words: PullWords; corner: 'pair' | 'keepsake'; still: boolean };

// The words of the yellow poster: the title, and the small text below it.
export function PullTitle({ layout, words, corner, still }: Props) {
  const { fontScale } = useWindowDimensions();
  const { title, text } = pullLines(layout, words, corner, fontScale);
  const spoken = title.map((line) => line.text).join(' ');
  const content = (
    <>
      <PosterWords isHeader lines={title} spoken={spoken[0].toUpperCase() + spoken.slice(1)} />
      <PosterWords lines={[text]} />
    </>
  );

  // On a poster that slides up the words move with it. On one that lies still they come later.
  if (!still) return content;
  return (
    <Arrive order={2} style={StyleSheet.absoluteFill}>
      {content}
    </Arrive>
  );
}
