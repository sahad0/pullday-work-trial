import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { ICON_SPACE, IconButton } from '@/components/IconButton';
import { useCloseOnLeave } from '@/features/reminder/useCloseOnLeave';

import { SettingsSheet, type SettingsStep } from './SettingsSheet';

export function SettingsButton() {
  const [step, setStep] = useState<SettingsStep>('closed');
  useCloseOnLeave(useCallback(() => setStep('closed'), []));

  return (
    // So the icon lines up with the text below it.
    <View style={{ marginRight: -ICON_SPACE }}>
      <IconButton
        testID="settings-button"
        icon="settings"
        accessibilityLabel="Settings"
        onPress={() => setStep('menu')}
      />
      <SettingsSheet step={step} onStep={setStep} />
    </View>
  );
}
