import type { ReactNode } from 'react';
import { useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';

import { Button, type ButtonProps } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { useTheme } from '@/theme';
import { scale } from '@/utils/scale';

import { BUTTON_MARGIN } from './layout';

type Props = {
  button: Pick<ButtonProps, 'label' | 'icon' | 'onPress' | 'loading'>;
  onRefresh?: () => Promise<unknown>;
  children: ReactNode;
};

// Every state of the Today screen: content on top, and one main button that never moves.
// Content that does not fit scrolls behind the button.
export function TodayLayout({ button, onRefresh, children }: Props) {
  const theme = useTheme();
  const [refreshing, setRefreshing] = useState(false);

  const pullToRefresh = async () => {
    setRefreshing(true);
    await onRefresh?.();
    setRefreshing(false);
  };

  return (
    <Screen padded={false} edges={['top', 'left', 'right']}>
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
          paddingTop: scale(11),
          paddingBottom: scale(14),
          paddingHorizontal: BUTTON_MARGIN,
          backgroundColor: theme.background,
        }}
      >
        <Button flat {...button} />
      </View>
    </Screen>
  );
}
