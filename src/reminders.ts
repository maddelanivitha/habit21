import { Platform } from 'react-native';
import { dayKey, reminderDates, type Habit } from './habit';

const prefix = 'habit21-';
let pending: Promise<unknown> = Promise.resolve();

function enqueue<T>(work: () => Promise<T>): Promise<T> {
  const result = pending.then(work);
  pending = result.catch(() => undefined);
  return result;
}

export function scheduleReminders(habits: Habit[], askForPermission = false) {
  return enqueue(async () => {
    if (Platform.OS !== 'ios') return false;
    const notifications = await import('expo-notifications');
    const permission = askForPermission
      ? await notifications.requestPermissionsAsync()
      : await notifications.getPermissionsAsync();
    if (!permission.granted && permission.ios?.status !== notifications.IosAuthorizationStatus.PROVISIONAL) return false;

    // iOS caps the number of pending local notifications. Refill on app launch and foreground.
    const upcoming = habits.flatMap(habit => reminderDates(habit).slice(0, 56).map(date => ({
      habit, date, identifier: prefix + habit.id + '-' + dayKey(date),
    }))).sort((left, right) => left.date.getTime() - right.date.getTime()).slice(0, 56);
    const desired = new Set(upcoming.map(item => item.identifier));
    const existing = new Set((await notifications.getAllScheduledNotificationsAsync()).map(request => request.identifier));
    for (const id of existing) {
      if (id.startsWith(prefix) && !desired.has(id)) await notifications.cancelScheduledNotificationAsync(id);
    }
    for (const { date, habit, identifier } of upcoming) {
      if (existing.has(identifier)) continue;
      await notifications.scheduleNotificationAsync({
        identifier,
        content: { title: 'Habit 21', body: `Time for ${habit.name}.` },
        trigger: { type: notifications.SchedulableTriggerInputTypes.DATE, date },
      });
    }
    return true;
  });
}

export function clearHabitReminders() {
  return enqueue(async () => {
    if (Platform.OS !== 'ios') return;
    const notifications = await import('expo-notifications');
    for (const request of await notifications.getAllScheduledNotificationsAsync()) {
      if (request.identifier.startsWith(prefix)) {
        await notifications.cancelScheduledNotificationAsync(request.identifier);
      }
    }
  });
}
