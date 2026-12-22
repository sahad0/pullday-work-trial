import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import type { Card, Rarity } from '@/api/contract';
import SwipeCard from '@/features/daily/SwipeCard';
import cardsData from '@/data/cards.json';
import { CARDS_PER_DAY, pickDailyCards } from '@/utils/daily';
import { formatDay, todayKey } from '@/utils/day';

const cards = cardsData as Card[];

type Answer = { cardId: string; guess: Rarity; correct: boolean };

const LABELS: Record<Rarity, string> = { common: 'Common', rare: 'Rare', holo: 'Holo' };

export default function TodayScreen() {
  const day = todayKey();
  const deck = useMemo(() => pickDailyCards(day, cards), [day]);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [last, setLast] = useState<Answer | null>(null);

  const current = deck[index];
  const done = index >= CARDS_PER_DAY;
  const correctCount = answers.filter((a) => a.correct).length;

  const handleSwipe = (guess: Rarity) => {
    const card = deck[index];
    if (!card) return;
    const answer = { cardId: card.id, guess, correct: card.rarity === guess };
    setAnswers((prev) => [...prev, answer]);
    setLast(answer);
  };

  const handleSwipeEnd = () => {
    setIndex((i) => Math.min(i + 1, CARDS_PER_DAY));
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#f6f6f6' }}>
      <View style={{ padding: 16 }}>
        <Text style={{ fontSize: 12, color: '#888' }}>{formatDay(day)}</Text>
        <Text style={{ fontSize: 22, fontWeight: '700', marginTop: 2 }}>Daily challenge</Text>
        <Text testID="swipe-progress" style={{ fontSize: 13, color: '#666', marginTop: 4 }}>
          {Math.min(answers.length, CARDS_PER_DAY)} / {CARDS_PER_DAY}
        </Text>
      </View>

      {done ? (
        <View testID="challenge-done" style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <Text style={{ fontSize: 20, fontWeight: '700' }}>Done for today</Text>
          <Text style={{ fontSize: 15, color: '#666', marginTop: 8 }}>
            {correctCount} of {CARDS_PER_DAY} right
          </Text>
          <Pressable
            testID="see-todays-card"
            onPress={() => router.push('/reveal')}
            style={{ marginTop: 24, backgroundColor: '#222', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 8 }}
          >
            <Text style={{ color: '#fff', fontWeight: '600' }}>See today&apos;s card</Text>
          </Pressable>
        </View>
      ) : (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          {current ? (
            <SwipeCard key={current.id} card={current} onSwipe={handleSwipe} onSwipeEnd={handleSwipeEnd} />
          ) : null}
          <Text style={{ fontSize: 12, color: '#999', marginTop: 16 }}>
            Left: common · Right: rare · Up: holo
          </Text>
        </View>
      )}

      {last && !done ? (
        <View style={{ padding: 16, alignItems: 'center' }}>
          <Text style={{ fontSize: 15, fontWeight: '600', color: last.correct ? 'green' : '#c00' }}>
            {last.correct ? 'Right' : 'Wrong'} · you said {LABELS[last.guess]}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
