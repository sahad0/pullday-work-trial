import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { ServerCard } from '@/api/types';
import { Screen } from '@/components/Screen';

import { RevealPage } from './RevealPage';
import { NEXT, type Beat } from './useBeat';

type Props = { card: ServerCard; onClose: () => void };

// The reveal with any card, for the developer menu. It starts at the card that waits face down. It has its
// own beat in memory and never reads or saves the won card, so the real reveal does not know about it.
export function RevealPreview({ card, onClose }: Props) {
  const [beat, setBeat] = useState<Beat>('ready');

  return (
    <Screen padded={false}>
      <View style={StyleSheet.absoluteFill}>
        <RevealPage
          reward={{ userId: '', day: '', streak: 0, bestStreak: 0, card }}
          beat={beat}
          onFinish={(finished) =>
            setBeat((current) => (current === finished ? NEXT[current] : current))
          }
          onDone={onClose}
        />
      </View>
    </Screen>
  );
}
