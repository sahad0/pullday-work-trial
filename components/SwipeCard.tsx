import { useRef } from 'react';
import { Animated, Dimensions, Image, PanResponder, Text, View } from 'react-native';

import type { Card, Rarity } from '@/api/contract';

const SWIPE_DISTANCE = 120;
const FLY_OUT_MS = 250;

type Props = {
  card: Card;
  onSwipe: (guess: Rarity) => void;
  onSwipeEnd: () => void;
};

export default function SwipeCard({ card, onSwipe, onSwipeEnd }: Props) {
  const position = useRef(new Animated.ValueXY()).current;
  const { width, height } = Dimensions.get('window');

  const flyOut = (toX: number, toY: number) => {
    Animated.timing(position, {
      toValue: { x: toX, y: toY },
      duration: FLY_OUT_MS,
      useNativeDriver: false,
    }).start();
    setTimeout(() => {
      position.setValue({ x: 0, y: 0 });
      onSwipeEnd();
    }, FLY_OUT_MS);
  };

  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderMove: (_, gesture) => {
      position.setValue({ x: gesture.dx, y: gesture.dy });
    },
    onPanResponderRelease: (_, gesture) => {
      if (gesture.dy < -SWIPE_DISTANCE && Math.abs(gesture.dy) > Math.abs(gesture.dx)) {
        onSwipe('holo');
        flyOut(gesture.dx, -height);
      } else if (gesture.dx > SWIPE_DISTANCE) {
        onSwipe('rare');
        flyOut(width * 1.5, gesture.dy);
      } else if (gesture.dx < -SWIPE_DISTANCE) {
        onSwipe('common');
        flyOut(-width * 1.5, gesture.dy);
      } else {
        Animated.spring(position, { toValue: { x: 0, y: 0 }, useNativeDriver: false }).start();
      }
    },
  });

  const rotate = position.x.interpolate({
    inputRange: [-width, 0, width],
    outputRange: ['-12deg', '0deg', '12deg'],
  });

  return (
    <Animated.View
      testID="swipe-card"
      {...panResponder.panHandlers}
      style={{
        width: width - 64,
        padding: 12,
        borderRadius: 12,
        backgroundColor: '#fff',
        shadowColor: '#000',
        shadowOpacity: 0.15,
        shadowRadius: 8,
        elevation: 4,
        transform: [{ translateX: position.x }, { translateY: position.y }, { rotate }],
      }}
    >
      <Image
        source={{ uri: card.imageUrl }}
        style={{ width: '100%', aspectRatio: 0.62, borderRadius: 8, backgroundColor: '#e5e5e5' }}
      />
      <View style={{ marginTop: 10 }}>
        <Text style={{ fontSize: 16, fontWeight: '700' }}>{card.cardName}</Text>
        <Text style={{ fontSize: 12, color: '#777', marginTop: 2 }}>{card.setName}</Text>
      </View>
    </Animated.View>
  );
}
