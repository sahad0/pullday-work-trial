import { Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { radius, spacing, useTheme } from '@/theme';

import { AppText } from './AppText';
import { Button } from './Button';

type Props = {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  confirmTestID?: string;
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
  onConfirm,
  onCancel,
}: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onCancel}
    >
      <Pressable
        accessible={false}
        onPress={onCancel}
        style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: theme.scrim }}
      >
        {/* Takes the touch, so a tap on the panel does not close it. */}
        <Pressable
          accessible={false}
          accessibilityViewIsModal
          style={{
            gap: spacing.lg,
            padding: spacing.xl,
            paddingBottom: insets.bottom + spacing.lg,
            borderTopLeftRadius: radius.xl,
            borderTopRightRadius: radius.xl,
            borderCurve: 'continuous',
            backgroundColor: theme.background,
          }}
        >
          <View style={{ gap: spacing.xs }}>
            <AppText variant="title" accessibilityRole="header">
              {title}
            </AppText>
            <AppText color="textSecondary">{message}</AppText>
          </View>
          <Button testID={confirmTestID} label={confirmLabel} onPress={onConfirm} />
          <Button label="Cancel" variant="secondary" onPress={onCancel} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}
