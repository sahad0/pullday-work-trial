import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { radius, spacing, useTheme } from '@/theme';

type Props = {
  visible: boolean;
  onClose: () => void;
  onBack?: () => void; // the back button of the phone, when it must not close the sheet
  art?: ReactNode; // below the content, up to the edges of the sheet
  children: ReactNode;
};

// A panel at the bottom, above a dark layer. It scrolls when very large text does not fit.
export function Sheet({ visible, onClose, onBack = onClose, art, children }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onBack}
    >
      <Pressable
        accessible={false}
        onPress={onClose}
        style={{
          flex: 1,
          justifyContent: 'flex-end',
          paddingTop: insets.top + spacing.lg,
          backgroundColor: theme.scrim,
        }}
      >
        {/* Takes the touch, so a tap on the panel does not close it. */}
        <Pressable
          accessible={false}
          accessibilityViewIsModal
          style={{
            flexShrink: 1,
            borderTopLeftRadius: radius.xl,
            borderTopRightRadius: radius.xl,
            borderCurve: 'continuous',
            overflow: 'hidden',
            backgroundColor: theme.background,
          }}
        >
          <ScrollView alwaysBounceVertical={false} style={{ flexGrow: 0 }}>
            <View
              style={{
                gap: spacing.lg,
                padding: spacing.xl,
                paddingBottom: art ? 0 : insets.bottom + spacing.lg,
              }}
            >
              {children}
            </View>
            {art}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
