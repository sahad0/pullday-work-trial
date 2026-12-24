import type { ReactNode } from 'react';
import { useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';

import { Button, type ButtonProps } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { useTheme, type ButtonColors } from '@/theme';

import { Arrive } from './Arrive';
import { Bone } from './Bone';
import { BUTTON_ABOVE, BUTTON_BELOW, BUTTON_MARGIN } from './layout';

const GOLD: ButtonColors = { background: 'accent', edge: 'accentEdge', text: 'onAccent' };

const ON_TOP = { position: 'absolute', left: 0, right: 0, bottom: 0, pointerEvents: 'box-none' } as const;

type Props = {
  // Without it there is a placeholder.
  button?: Pick<ButtonProps, 'label' | 'icon' | 'onPress' | 'loading'>;
  buttonGroupID?: string; // a second test ID, on a view around the button
  onRefresh?: () => Promise<unknown>;
  onViolet?: boolean; // The day is finished: the violet card goes on behind the button, and the button is gold.
  done?: boolean; // All cards of the day are sorted. Only for tests.
  children: ReactNode;
};

// Every state of the Today screen: content on top, and one main button that never moves.
// Content that does not fit scrolls behind the button.
export function TodayLayout({ button, onRefresh, onViolet = false, done = onViolet, buttonGroupID, children }: Props) {
  const theme = useTheme();
  const [refreshing, setRefreshing] = useState(false);

  const pullToRefresh = async () => {
    setRefreshing(true);
    await onRefresh?.();
    setRefreshing(false);
  };

  return (
    <Screen padded={false} edges={['top', 'left', 'right']}>
      <View testID={done ? 'challenge-done' : undefined} style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          refreshControl={
            onRefresh && <RefreshControl refreshing={refreshing} onRefresh={pullToRefresh} colors={[theme.primary]} />
          }
        >
          {children}
        </ScrollView>
        <View
          style={{
            paddingTop: BUTTON_ABOVE,
            paddingBottom: BUTTON_BELOW,
            paddingHorizontal: BUTTON_MARGIN,
            ...(onViolet ? ON_TOP : { backgroundColor: theme.background }),
          }}
        >
          {button ? (
            <Arrive order={3.5} bone="pill">
              <View testID={buttonGroupID}>
                <Button flat testID="today-button" colors={onViolet ? GOLD : undefined} {...button} />
              </View>
            </Arrive>
          ) : (
            <Bone shape="pill">
              <Button flat disabled label="Loading" onPress={() => {}} />
            </Bone>
          )}
        </View>
      </View>
    </Screen>
  );
}
