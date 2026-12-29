import { Pressable, View } from 'react-native';

import { useTheme } from '@/theme';

import { AppText } from './AppText';

const KEY = { height: 40, edge: 5, corner: 20 };
const TOUCH_AROUND = 6;

type Props = { label: string; onPress: () => void; isOpen?: boolean; testID?: string };

// A small thick cream key, like Undo in the challenge. Pressed, its face lies on its edge. Without an
// animation, so it costs the page nothing.
export function SmallKey({ label, onPress, isOpen, testID }: Props) {
  const theme = useTheme();

  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      hitSlop={TOUCH_AROUND}
      accessibilityRole="button"
      accessibilityState={{ expanded: isOpen }}
      style={{ alignSelf: 'flex-start', paddingBottom: KEY.edge }}
    >
      {({ pressed }) => (
        <>
          <View
            style={{
              position: 'absolute',
              top: KEY.edge,
              bottom: 0,
              left: 0,
              right: 0,
              borderRadius: KEY.corner,
              backgroundColor: theme.creamEdge,
            }}
          />
          <View
            style={{
              minWidth: 96,
              minHeight: KEY.height,
              alignItems: 'center',
              justifyContent: 'center',
              paddingHorizontal: 20,
              borderWidth: 1,
              borderRadius: KEY.corner,
              borderColor: theme.creamEdge,
              backgroundColor: theme.cream,
              transform: [{ translateY: pressed ? KEY.edge : 0 }],
            }}
          >
            <AppText variant="body" weight="extraBold" maxFontSizeMultiplier={1.4}>
              {label}
            </AppText>
          </View>
        </>
      )}
    </Pressable>
  );
}
