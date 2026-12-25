import { AppText } from '@/components/AppText';
import { ErrorPill } from '@/components/ErrorPill';

type Props = { section: string; done?: string; error?: string };

// What happened, below the buttons.
export function ActionResult({ section, done, error }: Props) {
  if (error) return <ErrorPill testID={`dev-error-${section}`} message={error} />;
  if (!done) return null;
  return (
    <AppText
      testID={`dev-done-${section}`}
      variant="label"
      color="success"
      accessibilityLiveRegion="polite"
    >
      {done}
    </AppText>
  );
}
