import { View } from 'react-native';

import { spacing } from '@/theme';

import { AppText } from './AppText';
import { ICON_SPACE, IconButton } from './IconButton';

type Props = {
  title: string;
  back?: { label: string; testID: string; onPress: () => void };
  closeTestID: string;
  onClose: () => void;
};

// The title of a sheet and its close button. The margins line up the icons themselves with the content below.
export function SheetHeader({ title, back, closeTestID, onClose }: Props) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {back ? (
        <View style={{ marginLeft: -ICON_SPACE }}>
          <IconButton
            testID={back.testID}
            icon="arrowLeft"
            accessibilityLabel={back.label}
            onPress={back.onPress}
          />
        </View>
      ) : null}
      {/* The padding: without it Android cuts the tail of the "g". */}
      <AppText
        variant="title"
        accessibilityRole="header"
        style={{ flex: 1, paddingBottom: spacing.xs }}
      >
        {title}
      </AppText>
      <View style={{ marginRight: -ICON_SPACE }}>
        <IconButton
          testID={closeTestID}
          icon="close"
          accessibilityLabel="Close"
          onPress={onClose}
        />
      </View>
    </View>
  );
}
