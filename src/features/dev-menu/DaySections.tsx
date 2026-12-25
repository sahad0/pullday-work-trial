import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/Button';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { spacing } from '@/theme';

import { ActionResult } from './ActionResult';
import { Section } from './Section';
import type { ActionName, DebugAction } from './useDebugAction';

const PHONE_LOSS =
  'A finish that waits is sent first. Then this phone deletes half-done swipes, a won card not revealed yet, and a finish that could not be sent.';

const RESETS = {
  resetToday: {
    title: 'Reset today?',
    message: `Deletes today’s finish and its card on the server. ${PHONE_LOSS}`,
  },
  resetAccount: {
    title: 'Reset account?',
    message: `Deletes every finished day and won card on the server, and sets the day back to normal. ${PHONE_LOSS}`,
  },
};

type Props = { action: DebugAction; signedIn: boolean };

// Moving the day, and the two resets. All of them change the account on the server.
export function DaySections({ action, signedIn }: Props) {
  const [asking, setAsking] = useState<keyof typeof RESETS>();
  const [shown, setShown] = useState<keyof typeof RESETS>('resetToday'); // Stays while the question fades out.
  const signInFirst = signedIn ? undefined : 'Sign in to use this.';

  const button = (name: ActionName) => ({
    variant: 'secondary' as const,
    disabled: !signedIn || (action.isPending && action.name !== name),
    loading: action.isPending && action.name === name,
  });
  const ask = (name: keyof typeof RESETS) => {
    setShown(name);
    setAsking(name);
  };
  const result = (section: string, names: ActionName[]) =>
    action.name && names.includes(action.name) ? (
      <ActionResult section={section} done={action.done} error={action.error} />
    ) : null;

  return (
    <>
      <Section
        title="Time"
        note={
          signInFirst ??
          'Moves the day of this account. A finish that waits is sent first. Swipes and won cards on this phone stay.'
        }
      >
        <View style={{ flexDirection: 'row', gap: spacing.md }}>
          <View style={{ flex: 1 }}>
            <Button
              {...button('back')}
              testID="dev-time-back"
              label="−1 day"
              accessibilityLabel="One day back"
              onPress={() => action.run('back')}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Button
              {...button('forward')}
              testID="dev-time-forward"
              label="+1 day"
              accessibilityLabel="One day forward"
              onPress={() => action.run('forward')}
            />
          </View>
        </View>
        {result('time', ['back', 'forward'])}
      </Section>

      <Section title="Today" note={signInFirst}>
        <Button
          {...button('resetToday')}
          testID="dev-reset-today"
          label="Reset today"
          onPress={() => ask('resetToday')}
        />
        <Button
          {...button('resetAccount')}
          testID="dev-reset-account"
          label="Reset account"
          onPress={() => ask('resetAccount')}
        />
        {result('today', ['resetToday', 'resetAccount'])}
      </Section>

      <ConfirmSheet
        visible={asking !== undefined}
        title={RESETS[shown].title}
        message={RESETS[shown].message}
        confirmLabel="Reset"
        confirmTestID="dev-reset-confirm"
        onConfirm={() => {
          setAsking(undefined);
          action.run(shown);
        }}
        onCancel={() => setAsking(undefined)}
      />
    </>
  );
}
