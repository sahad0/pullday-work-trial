import { View } from 'react-native';

import { spacing } from '@/theme';

import { AppText } from './AppText';
import { Button } from './Button';
import { Sheet } from './Sheet';

type Props = {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  confirmTestID?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
};

// Our own version of the system alert.
export function ConfirmSheet({
  visible,
  title,
  message,
  confirmLabel,
  confirmTestID,
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
}: Props) {
  return (
    <Sheet visible={visible} onClose={onCancel}>
      <View>
        {/* The padding: without it Android cuts the tail of a "g". */}
        <AppText variant="title" accessibilityRole="header" style={{ paddingBottom: spacing.xs }}>
          {title}
        </AppText>
        <AppText color="textSecondary">{message}</AppText>
      </View>
      <Button testID={confirmTestID} label={confirmLabel} onPress={onConfirm} />
      <Button testID="confirm-cancel" label={cancelLabel} variant="secondary" onPress={onCancel} />
    </Sheet>
  );
}
