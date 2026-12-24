import { onlineManager } from '@tanstack/react-query';
import { useCalendars } from 'expo-localization';
import { useSyncExternalStore } from 'react';
import { View } from 'react-native';

import type { ServerMe } from '@/api/types';
import { AppText } from '@/components/AppText';
import { usePendingCount } from '@/features/daily/pending';
import { spacing } from '@/theme';
import { useToday } from '@/utils/today';

import { Section } from './Section';

const useIsOnline = () =>
  useSyncExternalStore(
    (listener) => onlineManager.subscribe(listener),
    () => onlineManager.isOnline(),
  );

export function StatusSection({ user, serverUrl }: { user?: ServerMe; serverUrl: string }) {
  const online = useIsOnline();
  const { timeZone } = useCalendars()[0];

  return (
    <Section title="Status">
      <Row label="Account" value={user?.email ?? 'Signed out'} />
      {user ? <UserRows user={user} /> : null}
      <Row label="Phone timezone" value={timeZone ?? 'Unknown'} />
      <Row label="Internet" value={online ? 'Online' : 'Offline'} />
      <Row label="Server" value={serverUrl} />
    </Section>
  );
}

function UserRows({ user }: { user: ServerMe }) {
  const today = useToday();
  const unsent = usePendingCount(user.userId);
  const offset = user.debugOffsetDays;

  return (
    <>
      <Row label="Day on the server" value={user.today} testID="dev-today" />
      <Row label="Day in the app" value={today} testID="dev-app-today" />
      <Row label="Days moved" value={offset > 0 ? `+${offset}` : String(offset)} testID="dev-offset" />
      <Row label="Finishes not sent" value={String(unsent)} />
    </>
  );
}

function Row({ label, value, testID }: { label: string; value: string; testID?: string }) {
  return (
    <View accessible style={{ flexDirection: 'row', gap: spacing.md }}>
      <AppText variant="label" weight="medium" color="textSecondary" style={{ flex: 2 }}>
        {label}
      </AppText>
      <AppText testID={testID} variant="label" style={{ flex: 3 }}>
        {value}
      </AppText>
    </View>
  );
}
