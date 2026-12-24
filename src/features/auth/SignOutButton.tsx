import { useState } from 'react';

import { ConfirmSheet } from '@/components/ConfirmSheet';
import { MenuRow } from '@/components/MenuRow';
import { readPending } from '@/features/daily/pending';

import { signOut } from './auth';
import { getUser } from './session';

function hasUnsentDay(): boolean {
  const user = getUser();
  return user !== undefined && readPending(user.userId).length > 0;
}

// The only way to sign out: the row and the question it asks.
export function SignOutButton() {
  const [asking, setAsking] = useState(false);

  return (
    <>
      <MenuRow testID="sign-out-button" label="Sign out" onPress={() => setAsking(true)} />
      <ConfirmSheet
        visible={asking}
        title="Sign out?"
        message={
          asking && hasUnsentDay()
            ? 'You have a finished day that has not been sent yet. Signing out will lose it.'
            : 'Your streak and your cards are safe. Sign in again any time.'
        }
        confirmLabel="Sign out"
        confirmTestID="sign-out"
        onConfirm={signOut}
        onCancel={() => setAsking(false)}
      />
    </>
  );
}
