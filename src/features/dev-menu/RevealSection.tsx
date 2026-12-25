import { View } from 'react-native';

import type { Rarity } from '@/api/contract';
import { Button } from '@/components/Button';
import { RARITIES, spacing } from '@/theme';

import { ActionResult } from './ActionResult';
import { Section } from './Section';
import type { RevealPreviewState } from './useRevealPreview';

const ORDER: Rarity[] = ['common', 'rare', 'holo'];

type Props = { preview: RevealPreviewState; signedIn: boolean };

// Shows the reveal of each rarity with a sample card.
export function RevealSection({ preview, signedIn }: Props) {
  return (
    <Section
      title="Preview reveal"
      note={signedIn ? 'Shows a sample card. Nothing is won or saved.' : 'Sign in to use this.'}
    >
      <View style={{ gap: spacing.sm }}>
        {ORDER.map((rarity) => (
          <Button
            key={rarity}
            testID={`dev-reveal-${rarity}`}
            variant="secondary"
            label={RARITIES[rarity].label}
            accessibilityLabel={`Preview the ${rarity} reveal`}
            disabled={!signedIn || (preview.loading !== undefined && preview.loading !== rarity)}
            loading={preview.loading === rarity}
            onPress={() => preview.open(rarity)}
          />
        ))}
      </View>
      <ActionResult section="reveal" error={preview.error} />
    </Section>
  );
}
