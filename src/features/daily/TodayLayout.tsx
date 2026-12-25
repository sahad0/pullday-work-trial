import type { ReactNode } from 'react';
import { useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';

import { Button, type ButtonProps } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { useTheme, type ButtonColors, type ColorName } from '@/theme';

import { Arrive } from './Arrive';
import { Bone } from './Bone';
import { BUTTON_ABOVE, BUTTON_BELOW, BUTTON_MARGIN } from './layout';
import type { PosterColor } from './PosterSheet';

const GOLD: ButtonColors = { background: 'accent', edge: 'accentEdge', text: 'onAccent' };

// The placeholder of the button, when it lies on a poster.
const BONE_COLORS: Partial<Record<PosterColor, ColorName>> = {
  soft: 'background',
  yellow: 'accentSoft',
};

const ON_TOP = {
  position: 'absolute',
  left: 0,
  right: 0,
  bottom: 0,
  pointerEvents: 'box-none',
} as const;

type Props = {
  // Without it there is a placeholder.
  button?: Pick<ButtonProps, 'label' | 'icon' | 'onPress' | 'loading'>;
  buttonGroupID?: string; // a second test ID, on a view around the button
  onRefresh?: () => Promise<unknown>;
  poster?: PosterColor; // The poster in `children`: it goes on behind the button. On violet the button is gold.
  done?: boolean; // All cards of the day are sorted. Only for tests.
  children: ReactNode;
};

// Every state of the Today screen: content on top, and one main button that never moves.
// Content that does not fit scrolls behind the button.
export function TodayLayout({
  button,
  onRefresh,
  poster,
  done = poster === 'violet',
  buttonGroupID,
  children,
}: Props) {
  const theme = useTheme();
  const boneColor = poster && BONE_COLORS[poster];
  const [refreshing, setRefreshing] = useState(false);

  const pullToRefresh = async () => {
    setRefreshing(true);
    await onRefresh?.();
    setRefreshing(false);
  };

  return (
    // Its size must not change while the keyboard of signing in closes: the cards fly to places on it.
    <Screen padded={false} avoidKeyboard={false} edges={['top', 'left', 'right']}>
      <View testID={done ? 'challenge-done' : undefined} style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          refreshControl={
            onRefresh && (
              <RefreshControl
                refreshing={refreshing}
                onRefresh={pullToRefresh}
                colors={[theme.primary]}
              />
            )
          }
        >
          {children}
        </ScrollView>
        <View
          style={{
            paddingTop: BUTTON_ABOVE,
            paddingBottom: BUTTON_BELOW,
            paddingHorizontal: BUTTON_MARGIN,
            ...(poster ? ON_TOP : { backgroundColor: theme.background }),
          }}
        >
          {button ? (
            <Arrive order={3.5} bone="pill" boneColor={boneColor}>
              <View testID={buttonGroupID}>
                <Button
                  flat
                  testID="today-button"
                  colors={poster === 'violet' ? GOLD : undefined}
                  {...button}
                />
              </View>
            </Arrive>
          ) : (
            <Bone shape="pill" color={boneColor}>
              <Button flat disabled label="Loading" onPress={() => {}} />
            </Bone>
          )}
        </View>
      </View>
    </Screen>
  );
}
