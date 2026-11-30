import assert from 'node:assert/strict';
import test from 'node:test';
import { dayKey, dayNumber, getProgress, localDate, readHabit, reminderDates, setCheckIn, setReflection, timeKey } from '../src/habit.ts';

const habit = {
  category: 'Fitness', name: 'Stretch', startDate: '2027-03-13',
  reminderTime: '07:15', reward: 'New shoes', checkIns: {},
};

test('restores habit, reward, check-in, mood, and reflection from one saved record', () => {
  const checked = setCheckIn(habit, habit.startDate, 'yes');
  const reflected = setReflection(checked, habit.startDate, 'Good', ' A good start. ');
  assert.equal(readHabit(null), null);
  assert.deepEqual(readHabit(JSON.stringify(reflected)), {
    ...habit, checkIns: { [habit.startDate]: { status: 'yes', mood: 'Good', reflection: 'A good start.' } },
  });
  assert.deepEqual(habit.checkIns, {});
});

test('a deferred check-in can be completed without creating a second entry', () => {
  const deferred = setCheckIn(habit, habit.startDate, 'later');
  const completed = setCheckIn(deferred, habit.startDate, 'yes');
  assert.equal(getProgress(deferred, habit.startDate).completed, 0);
  assert.equal(getProgress(completed, habit.startDate).completed, 1);
  assert.deepEqual(Object.keys(completed.checkIns), [habit.startDate]);
});

test('a missed day breaks the streak and future days do not reset today’s streak', () => {
  const first = setCheckIn(habit, habit.startDate, 'yes');
  assert.equal(getProgress(first, habit.startDate).current, 1);
  assert.equal(getProgress(first, '2027-03-14').current, 1);
  const missed = setCheckIn(first, '2027-03-14', 'missed');
  const progress = getProgress(missed, '2027-03-14');
  assert.deepEqual([progress.best, progress.current, progress.missed], [1, 0, 1]);
});

test('calendar dates cross month and daylight-saving changes and bound the journey', () => {
  assert.equal(dayNumber(habit.startDate, '2027-03-14'), 2);
  assert.equal(dayNumber(habit.startDate, '2027-04-02'), 21);
  assert.throws(() => setCheckIn(habit, '2027-03-12', 'yes'));
  assert.throws(() => setCheckIn(habit, '2027-04-03', 'yes'));
});

test('reminders respect the local time and omit times that already passed', () => {
  const dates = reminderDates(habit, localDate(habit.startDate, '08:00'));
  assert.equal(dates.length, 20);
  assert.equal(dayKey(dates[0]), '2027-03-14');
  assert.equal(dayKey(dates.at(-1)), '2027-04-02');
  assert(dates.every(date => timeKey(date) === '07:15'));
});

test('long habits log on day 100 and day 200 and expire after their selected duration', async () => {
  const { localDate, dayKey, setCheckIn, getProgress } = await import('../src/habit.ts');
  const initial = { id: 'long', name: 'Reading', category: 'Learning', startDate: '2026-01-01', reminderTime: '07:00', reward: 'Book', duration: 200, checkIns: {} };
  const date = day => {
    const value = localDate(initial.startDate);
    value.setDate(value.getDate() + day - 1);
    return dayKey(value);
  };
  const updated = setCheckIn(setCheckIn(initial, date(100), 'yes'), date(200), 'yes');
  assert.equal(getProgress(updated, date(200)).completed, 2);
  assert.throws(() => setCheckIn(updated, date(201), 'yes'));
  assert.deepEqual(initial.checkIns, {});
});

test('migrates a single saved habit without losing history and prefers the new habit list', async () => {
  const { readHabits } = await import('../src/habit.ts');
  const legacy = { category: 'Fitness', name: 'Gym', startDate: '2026-01-01', reminderTime: '07:00', reward: 'Rest', checkIns: { '2026-01-01': { status: 'yes' } } };
  const migrated = readHabits(null, JSON.stringify(legacy));
  assert.deepEqual(migrated, [{ ...legacy, id: 'legacy', duration: 21 }]);
  assert.deepEqual(readHabits(JSON.stringify([...migrated, { ...legacy, id: 'second', duration: 100 }]), null).map(habit => habit.id), ['legacy', 'second']);
  assert.deepEqual(readHabits('[]', JSON.stringify(legacy)), []);
});
