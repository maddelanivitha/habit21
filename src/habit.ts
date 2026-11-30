export const DAYS = 21;
export const MAX_DAYS = 3650;
export const HABITS_KEY = 'habit21:habits:v2';
export const STORAGE_KEY = 'habit21:v1';

export const categories = ['Fitness', 'Learning', 'Wellness', 'Finance', 'Growth', 'Custom'] as const;
export type Category = typeof categories[number];
export const statuses = ['yes', 'later', 'missed'] as const;
export type Status = typeof statuses[number];
export const moods = ['Amazing', 'Good', 'Ok', 'Tired', 'Struggling'] as const;
export type Mood = typeof moods[number];

export type CheckIn = {
  status: Status;
  mood?: Mood;
  reflection?: string;
};

export type Habit = {
  id?: string;
  duration?: number;
  category: Category;
  name: string;
  startDate: string;
  reminderTime: string;
  reward: string;
  checkIns: Record<string, CheckIn>;
};

export const dayKey = (date: Date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map(part => String(part).padStart(2, '0')).join('-');

export const timeKey = (date: Date) =>
  [date.getHours(), date.getMinutes()].map(part => String(part).padStart(2, '0')).join(':');

export function localDate(day: string, time = '12:00'): Date {
  return new Date(day + 'T' + time + ':00');
}

export function dayNumber(start: string, current: string): number {
  return 1 + Math.round((Date.parse(current) - Date.parse(start)) / 86_400_000);
}

export const habitDuration = (habit?: Habit | null) => habit?.duration ?? DAYS;

export function setCheckIn(habit: Habit, day: string, status: Status): Habit {
  const index = dayNumber(habit.startDate, day);
  if (!(index >= 1 && index <= habitDuration(habit))) throw new Error('This day is outside the habit’s scheduled dates.');
  return {
    ...habit,
    checkIns: { ...habit.checkIns, [day]: { ...habit.checkIns[day], status } },
  };
}

export function setReflection(habit: Habit, day: string, mood: Mood | undefined, reflection: string): Habit {
  const checkIn = habit.checkIns[day];
  if (!checkIn) throw new Error('Log today before saving a reflection.');
  return {
    ...habit,
    checkIns: { ...habit.checkIns, [day]: { ...checkIn, mood, reflection: reflection.trim() } },
  };
}

export function getProgress(habit: Habit, today: string) {
  const cursor = localDate(habit.startDate);
  let best = 0;
  let current = 0;
  let missed = 0;
  let completed = 0;
  const days = Array.from({ length: habitDuration(habit) }, (_, index) => {
    const key = dayKey(cursor);
    cursor.setDate(cursor.getDate() + 1);
    const status = habit.checkIns[key]?.status;
    if (status === 'yes') {
      completed++;
      current++;
      best = Math.max(current, best);
    } else if (key < today || status === 'missed') {
      current = 0;
      if (status === 'missed') missed++;
    }
    return { key, status, index };
  });
  return { best, current, missed, completed, days };
}

export function reminderDates(habit: Habit, now = new Date()): Date[] {
  const start = localDate(habit.startDate);
  return Array.from({ length: habitDuration(habit) }, (_, offset) => {
    const date = new Date(start);
    date.setDate(start.getDate() + offset);
    return localDate(dayKey(date), habit.reminderTime);
  }).filter(date => date.getTime() > now.getTime());
}

export function readHabit(raw: string | null): Habit | null {
  if (raw === null) return null;
  const habit: Habit = JSON.parse(raw);
  if (!habit || !categories.includes(habit.category) || !habit.name || !habit.reward ||
      !/^\d{4}-\d{2}-\d{2}$/.test(habit.startDate) || !/^\d{2}:\d{2}$/.test(habit.reminderTime) ||
      !habit.checkIns || typeof habit.checkIns !== 'object' ||
      (habit.duration !== undefined && (!Number.isInteger(habit.duration) || habit.duration < 1 || habit.duration > MAX_DAYS))) {
    throw new Error('The saved habit could not be read.');
  }
  return habit;
}

export function readHabits(raw: string | null, legacy: string | null): Habit[] {
  if (raw === null) {
    const habit = readHabit(legacy);
    return habit ? [{ ...habit, id: 'legacy', duration: habitDuration(habit) }] : [];
  }
  const values: unknown = JSON.parse(raw);
  if (!Array.isArray(values)) throw new Error('The saved habits could not be read.');
  const ids = new Set<string>();
  return values.map(value => {
    const habit = readHabit(JSON.stringify(value));
    if (!habit || typeof habit.id !== 'string' || !habit.id || ids.has(habit.id)) {
      throw new Error('The saved habits could not be read.');
    }
    ids.add(habit.id);
    return habit;
  });
}
