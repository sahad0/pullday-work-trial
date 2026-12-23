import { useState } from 'react';
import { View } from 'react-native';

import { ConfirmSheet } from '@/components/ConfirmSheet';
import { IconButton } from '@/components/IconButton';

import { signOut } from './auth';

// The space around the icon, inside the touch area.
const INNER_SPACE = 12;

// The only way to sign out: the button and the question it asks.
export function SignOutButton() {
  const [asking, setAsking] = useState(false);

  return (
    // Moved out by the inner space, so the icon lines up with the text below it.
    <View style={{ marginRight: -INNER_SPACE }}>
      <IconButton
        testID="sign-out-button"
        icon="signOut"
        accessibilityLabel="Sign out"
        onPress={() => setAsking(true)}
      />
      <ConfirmSheet
        visible={asking}
        title="Sign out?"
        message="Your streak and your cards are safe. Sign in again any time."
        confirmLabel="Sign out"
        confirmTestID="sign-out"
        onConfirm={signOut}
        onCancel={() => setAsking(false)}
      />
    </View>
  );
}
