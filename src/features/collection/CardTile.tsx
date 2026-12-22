import { Image, Pressable, Text, View } from 'react-native';

import type { Card } from '@/api/contract';

type Props = {
  card: Card;
  owned: boolean;
  width: number;
  onPress: () => void;
};

export default function CardTile({ card, owned, width, onPress }: Props) {
  const imageWidth = width - 8;

  return (
    <Pressable testID={`tile-${card.id}`} onPress={onPress} style={{ width, padding: 4 }}>
      <Image
        source={{ uri: card.imageUrl }}
        style={{
          width: imageWidth,
          height: imageWidth * 1.66,
          borderRadius: 4,
          backgroundColor: '#e5e5e5',
          opacity: owned ? 1 : 0.35,
        }}
      />
      <View style={{ height: 36, marginTop: 4 }}>
        <Text style={{ fontSize: 12, fontWeight: '600' }}>{card.cardName}</Text>
        <Text style={{ fontSize: 10, color: '#777' }}>{card.setName}</Text>
      </View>
    </Pressable>
  );
}
