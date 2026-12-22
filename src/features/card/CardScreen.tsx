import { Stack, useLocalSearchParams } from 'expo-router';
import { Image, ScrollView, Text, View } from 'react-native';

import type { Card } from '@/api/contract';
import cardsData from '@/data/cards.json';
import { formatGrade, formatPrice } from '@/utils/format';

const cards = cardsData as Card[];

export default function CardScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const card = cards.find((c) => c.id === id);

  if (!card) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Text>Card not found</Text>
      </View>
    );
  }

  const first = card.priceHistory[0]?.priceCents ?? card.priceCents;
  const change = card.priceCents - first;

  return (
    <ScrollView testID={`card-details-${card.id}`} contentContainerStyle={{ padding: 16 }}>
      <Stack.Screen options={{ title: card.cardName }} />
      <Image
        source={{ uri: card.imageUrl }}
        style={{ width: '100%', aspectRatio: 0.6, borderRadius: 6, backgroundColor: '#e5e5e5' }}
        resizeMode="contain"
      />
      <Text style={{ fontSize: 20, fontWeight: '700', marginTop: 16 }}>{card.cardName}</Text>
      <Text style={{ fontSize: 13, color: '#666', marginTop: 4 }}>
        {card.setName}
        {card.cardNumber ? ` #${card.cardNumber}` : ''}
        {card.year ? ` (${card.year})` : ''}
      </Text>
      {card.variety ? <Text style={{ fontSize: 13, color: '#666' }}>{card.variety}</Text> : null}

      <View style={{ flexDirection: 'row', marginTop: 16 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 11, color: '#999' }}>Grade</Text>
          <Text style={{ fontSize: 16 }}>{formatGrade(card.grader, card.grade)}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 11, color: '#999' }}>Price</Text>
          <Text style={{ fontSize: 16 }}>{formatPrice(card.priceCents)}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 11, color: '#999' }}>Population</Text>
          <Text style={{ fontSize: 16 }}>{card.population}</Text>
        </View>
      </View>

      <Text style={{ fontSize: 12, color: change >= 0 ? 'green' : 'red', marginTop: 8 }}>
        {change >= 0 ? '+' : '-'}
        {formatPrice(Math.abs(change))} over 13 weeks
      </Text>

      <Text style={{ fontSize: 12, color: '#999', marginTop: 4 }}>
        Cert {card.certNumber}
      </Text>

      <Text style={{ fontSize: 15, lineHeight: 22, marginTop: 16 }}>{card.story}</Text>

      <Text style={{ fontSize: 13, fontWeight: '600', marginTop: 20 }}>Price history</Text>
      {card.priceHistory.map((p) => (
        <View
          key={p.date}
          style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: 1, borderColor: '#f0f0f0' }}
        >
          <Text style={{ fontSize: 13, color: '#666' }}>{p.date}</Text>
          <Text style={{ fontSize: 13 }}>{formatPrice(p.priceCents)}</Text>
        </View>
      ))}
    </ScrollView>
  );
}
