import { router } from 'expo-router';
import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button, BUTTON_HEIGHT } from '@/components/Button';

import { Section } from './Section';
import { usePullOffer } from './usePullOffer';

const openChallenge = () => router.push('/challenge');

// Below a card the user does not have: the way to win it. Yellow, like Today, while a pull waits. Sand when the
// pull of today is done, with the time until the next one.
export function PullStrip({ unit }: { unit: number }) {
  const offer = usePullOffer();
  if (!offer) return null;
  const canStart = 'start' in offer;

  return (
    <Section
      color={canStart ? 'yellow' : 'soft'}
      edge={33 * unit}
      up={0}
      // The price poster lies over its lower half, so the slope between them has no gap.
      style={{ height: 262 * unit, marginBottom: -130 * unit }}
    >
      <View
        style={{
          minHeight: BUTTON_HEIGHT,
          marginTop: 72 * unit,
          marginHorizontal: 17 * unit,
          justifyContent: 'center',
        }}
      >
        {canStart ? (
          <Button
            flat
            testID="card-start-pull"
            label={offer.start}
            icon="next"
            onPress={openChallenge}
          />
        ) : (
          <AppText variant="subhead" align="center">
            {offer.wait}
          </AppText>
        )}
      </View>
    </Section>
  );
}
