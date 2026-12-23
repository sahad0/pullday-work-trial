import { Image } from 'expo-image';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { BlankCard } from '@/components/BlankCard';
import { CardImage } from '@/components/CardImage';
import { useTheme } from '@/theme';

import type { KnownCard } from './useCard';

type Props = {
  card?: KnownCard;
  largeUrl?: string | null;
  missing: boolean;
  width: number;
  veilStyle: ComponentProps<typeof Animated.View>['style'];
  onDisplay: () => void; // the small picture is on the screen
};

// Three layers: the blank card, the small picture the binder already downloaded, then the large
// one on top. If one fails to load, the layer below it is what the user sees.
export function CardPhoto({ card, largeUrl, missing, width, veilStyle, onDisplay }: Props) {
  const theme = useTheme();
  const shape = [StyleSheet.absoluteFill, { borderRadius: width * 0.04, borderCurve: 'continuous' }] as const;

  if (!card) return <BlankCard width={width} />;
  const { id, cardName, thumbUrl } = card;

  return (
    // Real grey, which is too slow for the many tiles of the binder.
    <View style={missing ? { filter: 'grayscale(1)' } : undefined}>
      <CardImage card={{ id, cardName, thumbUrl }} width={width} decorative onDisplay={onDisplay} />
      {largeUrl ? (
        <Image source={largeUrl} contentFit="cover" transition={150} accessible={false} style={shape} />
      ) : null}
      {missing ? <Animated.View style={[shape, { backgroundColor: theme.missingVeil }, veilStyle]} /> : null}
    </View>
  );
}
