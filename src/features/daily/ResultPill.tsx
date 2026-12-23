import { AppText } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import { PopIn } from '@/components/PopIn';
import { radius, spacing, useTheme } from '@/theme';
import { scale } from '@/utils/scale';

import type { Result } from './useChallenge';

export function ResultPill({ result }: { result: Result }) {
  const theme = useTheme();
  const { correct, text } = result;

  return (
    <PopIn
      style={{
        position: 'absolute',
        bottom: '14%',
        minWidth: scale(292),
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.md,
        paddingHorizontal: spacing.xl,
        paddingVertical: scale(12),
        borderWidth: 2,
        borderRadius: radius.full,
        borderColor: correct ? theme.success : theme.accentEdge,
        backgroundColor: correct ? theme.mint : theme.surface,
      }}
    >
      <Icon name={correct ? 'check' : 'close'} size={26} strokeWidth={2.8} />
      <AppText testID="swipe-result" variant="subhead" maxFontSizeMultiplier={1.1}>
        {text}
      </AppText>
    </PopIn>
  );
}
