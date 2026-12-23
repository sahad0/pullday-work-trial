import type { ReactNode } from 'react';
import { View } from 'react-native';

import type { ServerCard } from '@/api/types';
import { AppText } from '@/components/AppText';
import { radius, spacing, typography, useTheme } from '@/theme';
import { formatStory } from '@/utils/format';
import { scale } from '@/utils/scale';

import { PriceChart, PriceChartSkeleton } from './PriceChart';

const PANEL_PADDING = scale(17);

// The part of the page that loads after the rest. `width` is the width of a panel.
export function CardDetails({ details, width }: { details?: ServerCard; width: number }) {
  // As in the design, the line starts a little to the right of its title.
  const chartWidth = width - PANEL_PADDING * 2 - scale(12);

  return (
    <>
      <Panel>
        {details ? <PriceChart history={details.priceHistory} width={chartWidth} /> : <PriceChartSkeleton />}
      </Panel>
      <View style={{ height: scale(2) }} />
      <Panel>
        <PanelTitle>Card story</PanelTitle>
        <AppText
          variant="label"
          weight="medium"
          color="textSecondary"
          maxFontSizeMultiplier={typography.body.maxScale}
        >
          {details ? formatStory(details) : 'Loading the story…'}
        </AppText>
      </Panel>
    </>
  );
}

function Panel({ children }: { children: ReactNode }) {
  const theme = useTheme();

  return (
    <View
      style={{
        paddingHorizontal: PANEL_PADDING,
        paddingTop: spacing.sm,
        paddingBottom: spacing.md,
        borderWidth: 1,
        borderColor: theme.surfaceMuted,
        borderRadius: radius.lg,
        borderCurve: 'continuous',
        backgroundColor: theme.surface,
      }}
    >
      {children}
    </View>
  );
}

// Sits on the top border of its panel, as in the design.
function PanelTitle({ children }: { children: string }) {
  const theme = useTheme();

  return (
    <View
      style={{
        alignSelf: 'flex-start',
        marginTop: -scale(20),
        marginLeft: -spacing.xs,
        paddingHorizontal: spacing.xs,
        backgroundColor: theme.background,
      }}
    >
      <AppText variant="large" weight="extraBold" accessibilityRole="header">
        {children}
      </AppText>
    </View>
  );
}
