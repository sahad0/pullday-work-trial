import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';

import { ICON_SPACE, IconButton } from '@/components/IconButton';
import { onNotificationTap } from '@/features/reminder/notifications';

import { SettingsSheet, type SettingsStep } from './SettingsSheet';

export function SettingsButton() {
  const [step, setStep] = useState<SettingsStep>('closed');

  // Another screen comes in front: without this the sheet would be open again on the way back.
  useFocusEffect(useCallback(() => () => setStep('closed'), []));
  // A tapped reminder goes to Today. When Today is already there, only this closes the sheet.
  useEffect(() => onNotificationTap(() => setStep('closed')), []);

  return (
    // So the icon lines up with the text below it.
    <View style={{ marginRight: -ICON_SPACE }}>
      <IconButton testID="settings-button" icon="settings" accessibilityLabel="Settings" onPress={() => setStep('menu')} />
      <SettingsSheet step={step} onStep={setStep} />
    </View>
  );
}
