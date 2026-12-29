import { useState } from 'react';
import { View } from 'react-native';

import type { ServerCard } from '@/api/types';
import { AppText } from '@/components/AppText';
import { SmallKey } from '@/components/SmallKey';
import { DrawnCard } from '@/features/daily/DrawnCard';

import { Section } from '../Section';
import { TiltedWord } from '../TiltedWord';
import { splitStory } from './splitStory';

const CLOSED_LINES = 2; // of the small text

// The yellow poster: the best sentence of the story is large, and a key opens the rest.
export function StoryPoster({ card, unit }: { card: ServerCard; unit: number }) {
  const [isOpen, setOpen] = useState(false);
  const { best, rest } = splitStory(card);

  return (
    <Section
      color="yellow"
      edge={93 * unit}
      up={64 * unit}
      testID="story"
      style={{ paddingTop: 278 * unit, paddingHorizontal: 30 * unit, paddingBottom: 98 * unit }}
    >
      <View
        accessible
        accessibilityRole="header"
        accessibilityLabel="Its story"
        pointerEvents="none"
        style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 260 * unit }}
      >
        <TiltedWord text="its" size={46 * unit} x={29 * unit} y={178 * unit} color="onAccent" />
        <TiltedWord text="story" size={92 * unit} x={27 * unit} y={250 * unit} color="primary" />
      </View>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ position: 'absolute', left: 282 * unit, top: 12 * unit }}
      >
        <DrawnCard width={112 * unit} back="sparkle" asPicture />
      </View>
      <AppText variant="subhead">{best}</AppText>
      {rest ? (
        <>
          <AppText
            color="onAccent"
            numberOfLines={isOpen ? undefined : CLOSED_LINES}
            style={{ marginTop: 10 * unit, marginBottom: 14 * unit }}
          >
            {rest}
          </AppText>
          <SmallKey
            testID="story-more"
            label={isOpen ? 'Less' : 'More'}
            isOpen={isOpen}
            onPress={() => setOpen(!isOpen)}
          />
        </>
      ) : null}
    </Section>
  );
}
