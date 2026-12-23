import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import type { CatalogueCard } from '@/api/types';
import { BlankCard } from '@/components/BlankCard';
import { CardImage } from '@/components/CardImage';

type Props = { card?: CatalogueCard; width: number };

// Three layers: the blank card, the small picture the binder already downloaded, then the large
// one on top. If one fails to load, the layer below it is what the user sees.
export function CardHero({ card, width }: Props) {
  if (!card) return <BlankCard width={width} />;

  return (
    <View>
      {/* The catalogue leaves out the story and the prices, which the picture does not use. */}
      <CardImage card={card} width={width} />
      {card.largeUrl ? (
        <Image
          source={card.largeUrl}
          contentFit="cover"
          transition={150}
          accessible={false}
          style={[StyleSheet.absoluteFill, { borderRadius: width * 0.04, borderCurve: 'continuous' }]}
        />
      ) : null}
    </View>
  );
}
