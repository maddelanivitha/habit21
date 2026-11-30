import { Platform } from 'react-native';
import { dayKey, reminderDates, type Habit } from './habit';

export async function scheduleReminders(habit: Habit, askForPermission = true): Promise<boolean> {
  if (Platform.OS !== 'ios') return false;
  const notifications = await import('expo-notifications');
  const permission = askForPermission
    ? await notifications.requestPermissionsAsync()
    : await notifications.getPermissionsAsync();
  if (!permission.granted && permission.ios?.status !== notifications.IosAuthorizationStatus.PROVISIONAL) {
    return false;
  }
  const existing = new Set((await notifications.getAllScheduledNotificationsAsync())
    .map(request => request.identifier));
  for (const date of reminderDates(habit)) {
    const identifier = 'habit21-' + dayKey(date);
    if (existing.has(identifier)) continue;
    await notifications.scheduleNotificationAsync({
      identifier,
      content: { title: 'Habit 21', body: `Time for ${habit.name}. Remember your Day 21 reward!` },
      trigger: { type: notifications.SchedulableTriggerInputTypes.DATE, date },
    });
  }
  return true;
}

export async function clearHabitReminders() {
  if (Platform.OS !== 'ios') return;
  const notifications = await import('expo-notifications');
  for (const request of await notifications.getAllScheduledNotificationsAsync()) {
    if (request.identifier.startsWith('habit21-')) {
      await notifications.cancelScheduledNotificationAsync(request.identifier);
    }
  }
}
