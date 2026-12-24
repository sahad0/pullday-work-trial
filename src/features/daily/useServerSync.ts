import { focusManager, onlineManager } from '@tanstack/react-query';
import { useCalendars } from 'expo-localization';
import { useEffect, useRef } from 'react';

import { queryClient } from '@/api/queryClient';
import { queryKeys } from '@/api/queryKeys';
import { sendOnboarded } from '@/features/auth/sendOnboarded';
import { useMe } from '@/features/auth/useMe';
import { refreshBinder } from '@/features/collection/useBinder';
import { useToday } from '@/utils/today';

import { usePendingCount } from './pending';
import { keepTrying } from './retryPending';
import { loadDaily } from './savedDaily';
import { sendPending } from './sendPending';
import { usePhotosReady } from './usePhotosReady';

// What the app does by itself while someone is signed in. Used once, in the layout of the tabs.
export function useServerSync() {
  useSendSaved();
  useRetryPending();
  usePhotosReady();
  useNewDay();
  useTimezone();
  useChangedElsewhere();
}

// Sends what only the phone knows when the app starts, is opened again, or gets internet back:
// the finished days, the timezone, and that the introduction is done.
function useSendSaved() {
  useEffect(() => {
    const send = async (active: boolean) => {
      if (!active) return;
      // After a failure they stay saved, for the next time.
      await sendPending().catch(() => {});
      await sendOnboarded().catch(() => {});
    };
    send(true);
    const stopFocus = focusManager.subscribe(send);
    const stopOnline = onlineManager.subscribe(send);
    return () => {
      stopFocus();
      stopOnline();
    };
  }, []);
}

// The answer of the server can get lost while the phone stays online and the app stays open. So a finished
// day is sent again until it is out of the saved list. A new finish starts with the short waits again.
function useRetryPending() {
  const { data: me } = useMe();
  const count = usePendingCount(me?.userId ?? '');

  useEffect(() => {
    if (count > 0) return keepTrying(sendPending);
  }, [count]);
}

// The streak can end at midnight. The cards follow by themselves, because their key has the day.
function useNewDay() {
  const today = useToday();
  const shownDay = useRef(today);

  useEffect(() => {
    if (shownDay.current === today) return;
    shownDay.current = today;
    queryClient.invalidateQueries({ queryKey: queryKeys.me });
  }, [today]);
}

// The phone is in another timezone: sendPending tells the server. If that fails, it is tried again with the
// next answer of /me, or when the app is opened again or gets internet back.
function useTimezone() {
  const { timeZone } = useCalendars()[0];
  const { data: me } = useMe();

  useEffect(() => {
    if (me && timeZone && me.timezone !== timeZone) sendPending().catch(() => {});
  }, [me, timeZone]);
}

// The day was finished on another phone, or reset on the server. /me is asked most often, so it knows first.
// Then the saved day and the won cards are old. A finish on this phone changes all of them together, so it
// asks nothing here.
function useChangedElsewhere() {
  const { data: me } = useMe();

  useEffect(() => {
    if (!me) return;
    const saved = loadDaily(me.today);
    if (saved?.day !== me.today || saved.completed === me.todayCompleted) return;
    queryClient.invalidateQueries({ queryKey: queryKeys.allDaily });
    queryClient.invalidateQueries({ queryKey: queryKeys.collection });
    refreshBinder();
  }, [me]);
}
