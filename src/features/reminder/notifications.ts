// The only file that talks to expo-notifications. Everything here is on the phone: no push server.
import * as Notifications from 'expo-notifications';

const CHANNEL = 'daily-reminder';

type PlannedNotification = { at: Date; title: string; body: string };

// Nothing is shown while the app is open: the user is already here.
Notifications.setNotificationHandler(null);

// The place of the reminder in the system settings of Android. iOS has none. Making it again changes nothing.
const makeChannel = () =>
  Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Daily reminder',
    importance: Notifications.AndroidImportance.DEFAULT,
  });

// Shows the question of the system. If the user said no before, the system may answer at once, without asking.
export async function askPermission() {
  await makeChannel(); // First: without one, Android 13 and later do not show the question.
  await Notifications.requestPermissionsAsync();
}

export async function isAllowed(): Promise<boolean> {
  const { granted } = await Notifications.getPermissionsAsync();
  // On Android the user can also turn off only this channel.
  const channel = await Notifications.getNotificationChannelAsync(CHANNEL);
  return granted && channel?.importance !== Notifications.AndroidImportance.NONE;
}

async function replaceAll(planned: PlannedNotification[]) {
  await Notifications.cancelAllScheduledNotificationsAsync();
  // Also the one that is still in the notification list: the app is open, or nobody is signed in.
  await Notifications.dismissAllNotificationsAsync();
  if (planned.length === 0) return;

  await makeChannel(); // A new phone can get the saved choice from a backup, but not the channel.
  if (!(await isAllowed())) return;

  for (const { at, title, body } of planned) {
    await Notifications.scheduleNotificationAsync({
      content: { title, body },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: at,
        channelId: CHANNEL,
      },
    });
  }
}

// One change after the other. Two at once could cancel first and then both schedule.
let last = Promise.resolve();

export function setNotifications(planned: PlannedNotification[]) {
  last = last
    .then(() => replaceAll(planned))
    .catch((error) => console.warn('The reminder could not be scheduled.', error));
}

export function onNotificationTap(onTap: () => void): () => void {
  const subscription = Notifications.addNotificationResponseReceivedListener(onTap);
  return () => subscription.remove();
}
