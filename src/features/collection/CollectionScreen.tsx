import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  AppState,
  AppStateStatus,
  Dimensions,
  FlatList,
  ScaledSize,
  Text,
  View,
} from 'react-native';

import type { Card } from '@/api/contract';
import CardTile from '@/features/collection/CardTile';
import cardsData from '@/data/cards.json';
import { OWNED_300 } from '@/data/owned';

const cards = cardsData as Card[];
const COLUMNS = 3;

export default function CollectionScreen() {
  const [ownedIds, setOwnedIds] = useState<string[]>(OWNED_300);
  const [window, setWindow] = useState<ScaledSize>(Dimensions.get('window'));
  const [lastActive, setLastActive] = useState(Date.now());
  const [refreshing, setRefreshing] = useState(false);

  const onAppState = (state: AppStateStatus) => {
    if (state === 'active') setLastActive(Date.now());
  };

  const onDimensions = ({ window }: { window: ScaledSize }) => {
    setWindow(window);
  };

  useFocusEffect(
    useCallback(() => {
      AppState.addEventListener('change', onAppState);
      Dimensions.addEventListener('change', onDimensions);
    }, []),
  );

  const toggleDemoOwned = () => {
    setOwnedIds((ids) => (ids.length ? [] : OWNED_300));
  };

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => {
      setLastActive(Date.now());
      setRefreshing(false);
    }, 600);
  };

  const tileWidth = window.width / COLUMNS;
  const updated = new Date(lastActive).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <View style={{ paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1, borderColor: '#eee' }}>
        <Text testID="collection-owned-count" onLongPress={toggleDemoOwned} style={{ fontSize: 16, fontWeight: '600' }}>
          {ownedIds.length} / {cards.length} owned
        </Text>
        <Text style={{ fontSize: 11, color: '#999', marginTop: 2 }}>Updated {updated}</Text>
      </View>
      <FlatList
        testID="collection-grid"
        data={cards}
        numColumns={COLUMNS}
        keyExtractor={(item) => item.id}
        refreshing={refreshing}
        onRefresh={onRefresh}
        renderItem={({ item }) => (
          <CardTile
            card={item}
            owned={ownedIds.includes(item.id)}
            width={tileWidth}
            onPress={() => router.push(`/card/${item.id}`)}
          />
        )}
        ListEmptyComponent={
          <Text style={{ padding: 24, textAlign: 'center', color: '#999' }}>No cards yet</Text>
        }
      />
    </View>
  );
}
