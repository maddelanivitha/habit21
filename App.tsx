import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ActivityIndicator, AppState, Image, KeyboardAvoidingView, Modal, Platform, Pressable,
  ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextStyle, type ViewStyle,
} from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { art } from './src/art';
import {
  dayKey, dayNumber, DAYS, getProgress, localDate, moods, readHabit, setCheckIn, setReflection,
  STORAGE_KEY, timeKey, type Category, type Habit, type Mood, type Status,
} from './src/habit';
import Picker from './src/Picker';
import { scheduleReminders } from './src/reminders';

const color = {
  cream: '#FAF6EE', olive: '#40371D', orange: '#D98C4A', burnt: '#A65221',
  sage: '#BDBFA6', muted: '#7A6F55', line: '#E8E4DA', white: '#FFFFFF',
  summary: '#E1E0CD', gray: '#88897B', selected: '#FFF2E1',
};

const font = {
  normal: 'DMSans_400Regular', medium: 'DMSans_500Medium', strong: 'DMSans_600SemiBold',
  bold: 'DMSans_700Bold', serif: 'DMSerifDisplay_400Regular', italic: 'DMSerifDisplay_400Regular_Italic',
  greeting: 'CormorantGaramond_400Regular', nav: 'Inter_400Regular', subtitle: 'PlusJakartaSans_600SemiBold',
};

const fonts = {
  DMSerifDisplay_400Regular: require('@expo-google-fonts/dm-serif-display/400Regular/DMSerifDisplay_400Regular.ttf'),
  DMSerifDisplay_400Regular_Italic: require('@expo-google-fonts/dm-serif-display/400Regular_Italic/DMSerifDisplay_400Regular_Italic.ttf'),
  DMSans_400Regular: require('@expo-google-fonts/dm-sans/400Regular/DMSans_400Regular.ttf'),
  DMSans_500Medium: require('@expo-google-fonts/dm-sans/500Medium/DMSans_500Medium.ttf'),
  DMSans_600SemiBold: require('@expo-google-fonts/dm-sans/600SemiBold/DMSans_600SemiBold.ttf'),
  DMSans_700Bold: require('@expo-google-fonts/dm-sans/700Bold/DMSans_700Bold.ttf'),
  CormorantGaramond_400Regular: require('@expo-google-fonts/cormorant-garamond/400Regular/CormorantGaramond_400Regular.ttf'),
  Inter_400Regular: require('@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf'),
  PlusJakartaSans_600SemiBold: require('@expo-google-fonts/plus-jakarta-sans/600SemiBold/PlusJakartaSans_600SemiBold.ttf'),
};

const categoryCards = [
  ['Fitness', 'Gym, running, sport', 'dumbbell'],
  ['Learning', 'Books, skills, courses', 'book'],
  ['Wellness', 'Meditate, sleep, rest', 'wellness'],
  ['Custom', 'Build your own habit', 'custom'],
  ['Growth', 'Journal, goals, reflect', 'chart'],
  ['Growth', 'Journal, goals, reflect', 'pencil'],
] as const;

const rewardCards = [
  ['New shoes', 'Treat yourself'], ['Spa day', 'Self-care'],
  ['Vacation', 'Adventure'], ['Dinner out', 'Celebrate'],
  ['New gear', 'For your habit'], ['Movie night', 'Enjoy & unwind'],
] as const;

const responses = [
  ['yes', 'Yes, I did it ✓', 'Streak continues — great work!'],
  ['later', 'Not yet today', "I’ll do it later today"],
  ['missed', 'I missed today', 'No judgment. Tomorrow is fresh.'],
] as const;

const moodIcons = ['😄', '🙂', '😐', '😞', '😤'];
type Screen = 'home' | 'category' | 'details' | 'reward' | 'commit' | 'checkin' | 'reflection' | 'streak' | 'rewards' | 'profile';
type Art = keyof typeof art;

function Label({ children, size = 15, face = font.normal, tint = color.olive, style }: {
  children: ReactNode; size?: number; face?: string; tint?: string; style?: StyleProp<TextStyle>;
}) {
  return <Text style={[{ fontFamily: face, fontSize: size, color: tint }, style]}>{children}</Text>;
}

function Artwork({ name, width = 24, height = width }: { name: Art; width?: number; height?: number }) {
  return <Image source={art[name]} resizeMode="contain" style={{ width, height }} accessible={false} />;
}

function Button({ title, onPress, disabled = false, dark = false, compact = false, arrow = false, style }: {
  title: string; onPress: () => void; disabled?: boolean; dark?: boolean; compact?: boolean;
  arrow?: boolean; style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled}
      onPress={onPress} style={({ pressed }) => [
        styles.button, compact && styles.compact, dark && { backgroundColor: color.burnt },
        pressed && { opacity: 0.85 }, style,
      ]}>
      <Label size={compact ? 15 : 17} face={compact ? font.medium : font.strong} tint={color.cream}
        style={{ textAlign: 'center' }}>{title}</Label>
      {arrow && <View style={styles.buttonArrow}><Artwork name="arrow" width={20} /></View>}
    </Pressable>
  );
}

function Heading({ title, subtitle, accent = false }: { title: string; subtitle: string; accent?: boolean }) {
  return <View style={{ marginBottom: 14 }}>
    <Label size={20} face={font.strong} style={{ letterSpacing: -0.8 }}>{title}</Label>
    <Label tint={accent ? color.orange : color.muted}>{subtitle}</Label>
  </View>;
}

function Field({ label, value, placeholder, onChange, onPress, icon }: {
  label: string; value: string; placeholder: string; onChange?: (value: string) => void;
  onPress?: () => void; icon?: Art;
}) {
  return <View style={{ gap: 3 }}>
    <Label size={12} tint={color.orange}>{label}</Label>
    {onChange ? (
      <TextInput accessibilityLabel={label} placeholder={placeholder} placeholderTextColor="#A5A193"
        value={value} onChangeText={onChange} maxLength={100} returnKeyType="done" style={styles.field} />
    ) : (
      <Pressable accessibilityRole="button" accessibilityLabel={value ? label + ', ' + value : label}
        onPress={onPress} style={[styles.field, styles.row]}>
        <Label size={14} tint={value ? color.olive : '#A5A193'}>{value || placeholder}</Label>
        {icon && <Artwork name={icon} />}
      </Pressable>
    )}
  </View>;
}

const displayDate = (day: string, abbreviated = false) =>
  day ? localDate(day).toLocaleDateString('en-US', { month: abbreviated ? 'short' : 'long', day: 'numeric', year: 'numeric' }) : '';
const displayTime = (time: string) =>
  time ? localDate('2025-01-01', time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '';

function AppContent() {
  const insets = useSafeAreaInsets();
  const [loaded, fontError] = useFonts(fonts);
  const [habit, setHabit] = useState<Habit | null>(null);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [screen, setScreen] = useState<Screen>('home');
  const [category, setCategory] = useState<Category>('Fitness');
  const [name, setName] = useState('');
  const [startDate, setStartDate] = useState('');
  const [reminder, setReminder] = useState('');
  const [reward, setReward] = useState('');
  const [today, setToday] = useState(() => dayKey(new Date()));
  const [activeDay, setActiveDay] = useState(today);
  const [status, setStatus] = useState<Status>();
  const [mood, setMood] = useState<Mood>();
  const [reflection, setReflectionText] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const [picker, setPicker] = useState<'date' | 'time'>();
  const [pickerValue, setPickerValue] = useState(new Date());

  async function restore() {
    setLoadError(false);
    try {
      const saved = readHabit(await AsyncStorage.getItem(STORAGE_KEY));
      setHabit(saved);
      if (saved && Platform.OS === 'ios') {
        void scheduleReminders(saved, false).catch(() => setNotice('Your reminder time is saved. Alerts could not be scheduled.'));
      }
      setReady(true);
    } catch {
      setLoadError(true);
    }
  }

  useEffect(() => {
    void restore();
    const refresh = () => setToday(dayKey(new Date()));
    const subscription = AppState.addEventListener('change', state => { if (state === 'active') refresh(); });
    const timer = setInterval(refresh, 30_000);
    return () => { subscription.remove(); clearInterval(timer); };
  }, []);

  function navigate(next: Screen) {
    setError('');
    setScreen(next);
  }

  async function save(next: Habit, destination: Screen, afterSave?: () => void) {
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    setError('');
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setHabit(next);
      afterSave?.();
      navigate(destination);
    } catch {
      setError('Couldn’t save on this device. Try again.');
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  function openPicker(mode: 'date' | 'time') {
    setError('');
    setPickerValue(mode === 'date'
      ? (startDate ? localDate(startDate) : new Date())
      : localDate(dayKey(new Date()), reminder || '07:00'));
    setPicker(mode);
  }

  function acceptPicker() {
    if (picker === 'date') {
      const date = dayKey(pickerValue);
      if (date < dayKey(new Date())) {
        setError('Choose today or a future start date.');
        return;
      }
      setStartDate(date);
    }
    if (picker === 'time') setReminder(timeKey(pickerValue));
    setPicker(undefined);
  }

  function reviewDetails() {
    if (!name.trim()) return setError('Enter your habit name.');
    if (!startDate || startDate < dayKey(new Date())) return setError('Choose today or a future start date.');
    if (!reminder) return setError('Set a daily reminder time.');
    navigate('reward');
  }

  function commit() {
    if (startDate < dayKey(new Date())) {
      navigate('details');
      setError('Choose today or a future start date.');
      return;
    }
    const next: Habit = { category, name: name.trim(), startDate, reminderTime: reminder, reward: reward.trim(), checkIns: {} };
    void save(next, 'home', () => {
      if (Platform.OS === 'ios') {
        void scheduleReminders(next).then(active => {
          if (!active) setNotice('Your reminder time is saved. Allow Habit 21 notifications in iOS Settings to receive alerts.');
        }).catch(() => setNotice('Your reminder time is saved. Alerts could not be scheduled.'));
      }
    });
  }

  function openCheckIn() {
    if (!habit) return navigate('category');
    const date = dayKey(new Date());
    const day = dayNumber(habit.startDate, date);
    if (day < 1 || day > DAYS) return navigate('streak');
    setActiveDay(date);
    setStatus(habit.checkIns[date]?.status);
    navigate('checkin');
  }

  function openReflection(day: string, source = habit) {
    setActiveDay(day);
    setMood(source?.checkIns[day]?.mood);
    setReflectionText(source?.checkIns[day]?.reflection ?? '');
    navigate('reflection');
  }

  function logToday() {
    if (!habit || !status) return setError('Choose how today went.');
    if (dayKey(new Date()) !== activeDay) {
      setToday(dayKey(new Date()));
      navigate('home');
      return;
    }
    const next = setCheckIn(habit, activeDay, status);
    if (status === 'later') {
      void save(next, 'home');
      return;
    }
    void save(next, 'reflection', () => {
      setMood(next.checkIns[activeDay].mood);
      setReflectionText(next.checkIns[activeDay].reflection ?? '');
    });
  }

  const day = habit ? dayNumber(habit.startDate, today) : 0;
  const progress = habit ? getProgress(habit, today) : undefined;
  const currentCheck = habit?.checkIns[today];
  const showingNav = !['details', 'reward'].includes(screen);
  const adding = ['category', 'details', 'reward', 'commit'].includes(screen);
  const home = screen === 'home';
  const title = adding ? 'Habit' : screen === 'rewards' ? 'Rewards' : screen === 'profile' ? 'Profile' : 'Streak';

  function goBack() {
    const previous: Partial<Record<Screen, Screen>> = {
      details: 'category', reward: 'details', commit: 'reward', reflection: 'streak',
    };
    navigate(previous[screen] ?? 'home');
  }

  function navItem(icon: Art, text: string, target: Screen, active: boolean) {
    return <Pressable accessibilityRole="button" accessibilityLabel={text} onPress={() => navigate(target)}
      style={styles.navItem}>
      <Artwork name={icon} />
      <Label face={font.nav} size={10} tint={active ? color.burnt : color.sage}>{text}</Label>
    </Pressable>;
  }

  function stats() {
    if (!progress) return null;
    const values = [['BEST', progress.best], ['CURRENT', progress.current], ['MISSED', progress.missed]] as const;
    return <View style={[styles.row, { gap: 16 }]}>
      {values.map(([label, value]) => <View key={label} style={styles.stat}>
        <Label face={font.strong} size={13}>{label}</Label>
        <Label face={font.bold} tint={color.burnt} size={24}>{value}</Label>
      </View>)}
    </View>;
  }

  function progressBar() {
    return <View style={styles.daily}>
      <View style={styles.row}>
        <Label size={12} tint={color.gray}>Daily Update</Label>
        <Label size={12} tint={color.orange}>{Math.round((progress?.completed ?? 0) / DAYS * 100)} %</Label>
      </View>
      <View style={styles.dots} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {progress?.days.map(({ index, status, key }) => <View key={key} style={[
          styles.dot, status === 'yes' && { backgroundColor: color.burnt },
          status === 'missed' && { backgroundColor: color.sage },
          index + 1 === day && !status && { backgroundColor: color.white, borderWidth: 1.5, borderColor: color.orange },
        ]} />)}
      </View>
    </View>;
  }

  function rewardStrip() {
    return <View style={styles.rewardStrip}>
      <Label size={11} face={font.medium}>YOUR REWARD IS WAITING</Label>
      <Label size={16} face={font.strong} tint={color.burnt}>{habit?.reward}</Label>
    </View>;
  }

  if ((!loaded && !fontError) || !ready) {
    return <View style={[styles.root, styles.center]}>
      {loadError ? <><Text>Couldn’t open your saved habit.</Text><Button title="Try again" onPress={() => void restore()} /></>
        : <ActivityIndicator color={color.burnt} accessibilityLabel="Loading Habit 21" />}
    </View>;
  }

  return (
    <KeyboardAvoidingView style={[styles.root, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar style="dark" />
      <View style={[styles.header, home && styles.homeHeader]}>
        {home
          ? <Artwork name="logo" width={138} height={68} />
          : <>
            <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={goBack} hitSlop={8} style={styles.back}>
              <Artwork name="back" width={10} height={17} />
            </Pressable>
            <Label face={font.serif} size={24}>{title}</Label>
          </>}
        <Pressable accessibilityRole="button" accessibilityLabel="Open profile"
          onPress={() => navigate('profile')} style={styles.avatar}>
          <Artwork name="avatar" width={43} height={38} />
        </Pressable>
      </View>
      <ScrollView key={screen} style={{ flex: 1 }} keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, ['checkin', 'reflection', 'streak'].includes(screen) && { paddingHorizontal: 20 }]}>
        {home && !habit && <>
          <View style={{ marginTop: 20, marginBottom: 17 }}>
            <Label face={font.greeting} size={32} style={{ lineHeight: 38 }}>Hi, Abby.</Label>
            <Label face={font.subtitle} size={13} tint={color.orange}>Ready to build your first habit</Label>
          </View>
          <View style={styles.hero}>
            <Artwork name="hero" width={180} height={177} />
            <Label face={font.italic} size={15} style={{ textAlign: 'center', lineHeight: 20 }}>
              {'Begin today.\nReward yourself on Day 21.'}
            </Label>
          </View>
          <View style={styles.spacer} />
          <Button title="Start my first habit" onPress={() => navigate('category')} style={styles.firstButton} />
        </>}
        {home && habit && <>
          <View style={{ marginTop: 14, marginBottom: 32 }}>
            <Label face={font.greeting} size={32} style={{ lineHeight: 38 }}>Good Morning Abby!</Label>
            <Label face={font.subtitle} size={13} tint={color.orange}>
              {day < 1 ? 'Your journey starts ' + displayDate(habit.startDate, true)
                : day > DAYS ? 'Your 21-day journey is complete' : `Day ${day} of your journey to build a better you`}
            </Label>
          </View>
          <View style={styles.summaryHome}>
            <View style={styles.badge}><Label size={10} face={font.strong}>Day {Math.min(DAYS, Math.max(1, day))} of 21</Label></View>
            <View style={styles.row}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Label size={12} tint={color.gray}>Today’s Habit</Label>
                <Label size={24} face={font.serif} style={{ marginTop: 5 }}>{habit.name}</Label>
              </View>
              {habit.category === 'Fitness' && <Artwork name="fitness" width={60} height={38} />}
            </View>
            <View style={[styles.row, { marginTop: 18, gap: 6 }]}>
              <View style={styles.inline}><Artwork name={categoryCards.find(item => item[0] === habit.category)![2]} width={16} />
                <Label size={13} tint={color.gray}>{habit.category}</Label></View>
              <View style={styles.inline}><Artwork name="clock" width={15} />
                <Label size={13} tint={color.gray}>Reminder</Label>
                <Label size={13} tint={color.burnt}>{displayTime(habit.reminderTime)}</Label></View>
            </View>
            <View style={[styles.row, { marginTop: 18, gap: 8 }]}>
              <View style={styles.inline}><Artwork name="gift" width={16} /><Label size={13} tint={color.gray}>Reward</Label></View>
              <Label size={13} tint={color.burnt} style={{ flexShrink: 1, textAlign: 'right', fontStyle: 'italic' }}>“{habit.reward}”</Label>
            </View>
            <View style={{ marginTop: 28 }}>{progressBar()}</View>
            <Button compact title={day < 1 ? 'View journey' : day > DAYS ? 'View progress'
              : currentCheck?.status === 'yes' ? 'View today’s reflection'
              : currentCheck?.status === 'missed' ? 'Review today’s check-in' : `Complete Day ${day}`}
              onPress={() => currentCheck?.status === 'yes' ? openReflection(today) : openCheckIn()}
              style={{ marginTop: 27 }} />
          </View>
          {notice !== '' && <Label size={13} tint={color.muted} style={{ marginTop: 16 }}>{notice}</Label>}
        </>}
        {screen === 'category' && <>
          <Heading title="Choose a category" subtitle="What kind of habit do you want to build?" accent />
          <View style={styles.categoryGrid}>
            {categoryCards.map(([item, caption, icon]) => <Pressable key={icon} accessibilityRole="button"
              onPress={() => { setCategory(item); navigate('details'); }} style={styles.category}>
              <Artwork name={icon} width={icon === 'custom' ? 19 : 24} />
              <View style={{ marginTop: 8 }}>
                <Label face={font.strong}>{item}</Label>
                <Label size={11} tint={color.sage} style={{ marginTop: 2 }}>{caption}</Label>
              </View>
            </Pressable>)}
          </View>
        </>}
        {screen === 'details' && <>
          <Heading title="Name your Habit" subtitle="What do you want to build in 21 days?" />
          <View style={{ gap: 12 }}>
            <Field label="Habit Name" value={name} placeholder="Enter your Habit" onChange={setName} />
            <Field label="Start Date" value={displayDate(startDate)} placeholder="Choose a start date"
              icon="calendar" onPress={() => openPicker('date')} />
            <Field label="Reminder Time" value={displayTime(reminder)} placeholder="Set a daily reminder"
              icon="clock" onPress={() => openPicker('time')} />
          </View>
          <View style={styles.why}>
            <Artwork name="days" width={39} height={40} />
            <View style={{ flex: 1 }}>
              <Label size={13} tint={color.burnt} style={{ fontStyle: 'italic' }}>Why 21 days?</Label>
              <Label size={11} face={font.medium}>21 days is a strong starting point. Build your foundation, then decide how far you want to go.</Label>
            </View>
          </View>
          <Button title="Start My 21 Day Journey" arrow onPress={reviewDetails} style={{ marginTop: 24 }} />
        </>}
        {screen === 'reward' && <>
          <Heading title="Set your reward" subtitle="What will you earn on Day 21?" />
          <Field label="Your Reward" value={reward} placeholder={'e.g. "Buy a new pair of shoes"'} onChange={setReward} />
          <Label size={13} face={font.strong} tint={color.muted} style={{ marginVertical: 13 }}>Need inspiration?</Label>
          <View style={styles.rewardGrid}>
            {rewardCards.map(([item, caption]) => <Pressable key={item} accessibilityRole="button"
              aria-pressed={reward === item} onPress={() => setReward(item)}
              style={[styles.idea, reward === item && { backgroundColor: color.selected }]}>
              <Label face={font.strong} size={14}>{item}</Label>
              <Label size={12} tint={color.sage}>{caption}</Label>
            </Pressable>)}
          </View>
          <Button title="Save" style={{ marginTop: 154 }}
            onPress={() => reward.trim() ? navigate('commit') : setError('Enter or choose your Day 21 reward.')} />
        </>}
        {screen === 'commit' && <>
          <Heading title="It’s time to commit." subtitle="Lock in your habit for 21 days." />
          <View style={styles.commitCard}>
            <View style={[styles.row, { paddingHorizontal: 6, gap: 10 }]}>
              <View style={{ flex: 1 }}>
                <Label size={11} tint={color.gray}>YOUR HABIT</Label>
                <Label size={24} face={font.serif} style={{ marginTop: 6 }}>{name.trim()}</Label>
              </View>
              <View style={styles.categoryPill}><Label size={12} face={font.strong} tint={color.cream}>{category}</Label></View>
            </View>
            <View style={styles.commitReward}>
              <View style={styles.inline}><Artwork name="gift" width={16} />
                <Label size={11} face={font.strong} tint={color.gray}>REWARD ON DAY 21</Label></View>
              <Label size={18} face={font.serif} tint={color.burnt} style={{ marginTop: 10 }}>“{reward.trim()}”</Label>
            </View>
            <View style={[styles.row, { alignItems: 'flex-start', gap: 8 }]}>
              {([['START', displayDate(startDate, true)], ['REMINDER', displayTime(reminder)], ['DURATION', '21 days']]).map(([tag, value]) =>
                <View key={tag} style={{ flex: 1, gap: 5 }}>
                  <Label size={11} face={font.strong}>{tag}</Label><Label size={13} tint={color.burnt}>{value}</Label>
                </View>)}
            </View>
          </View>
          <Button title="Let’s Begin Day 1" onPress={commit} disabled={busy} style={{ marginTop: 209 }} />
        </>}
        {screen === 'checkin' && habit && <>
          <Label face={font.serif} size={24}>{habit.name}</Label>
          <Label size={17}>Did you do it today?</Label>
          <View accessibilityRole="radiogroup" style={{ gap: 16, marginTop: 26 }}>
            {responses.map(([id, item, caption]) => <Pressable key={id} accessibilityRole="radio"
              accessibilityState={{ checked: id === status }} onPress={() => { setStatus(id); setError(''); }}
              style={[styles.option, id === status && styles.selectedOption]}>
              <View style={[styles.radio, status && { borderColor: 'transparent' }]} />
              <View style={{ flex: 1, gap: 4 }}>
                <Label size={17} face={font.strong}>{item}</Label>
                <Label size={13} tint={color.muted}>{caption}</Label>
              </View>
            </Pressable>)}
          </View>
          <View style={{ marginTop: 22 }}>{rewardStrip()}</View>
          <Button compact title="Log Today" onPress={logToday} disabled={busy} dark={Boolean(status)}
            style={{ marginTop: 42, marginHorizontal: 20 }} />
        </>}
        {screen === 'reflection' && habit && <>
          <View style={[styles.row, { gap: 10, marginBottom: 20 }]}>
            <View style={{ flex: 1 }}><Label size={24} face={font.serif}>{habit.name}</Label></View>
            {habit.category === 'Fitness' && <Artwork name="reflectionFitness" width={60} height={38} />}
          </View>
          <View style={[styles.streakCard, styles.row]}>
            <View style={{ flex: 1, gap: 14 }}><Label tint={color.burnt} face={font.medium}>Current Streak</Label>
              <View style={styles.streakLine} /></View>
            <View style={[styles.inline, { marginLeft: 28 }]}><Label size={24} face={font.bold}>{progress?.current}</Label><Artwork name="fire" /></View>
          </View>
          <View style={[styles.streakCard, { marginVertical: 20, gap: 12 }]}>
            <Label face={font.medium}>How did today feel?</Label>
            <View style={[styles.row, { flexWrap: 'wrap', gap: 2 }]}>
              {moods.map((item, index) => <Pressable key={item} accessibilityRole="button" accessibilityLabel={item}
                aria-pressed={mood === item} onPress={() => setMood(mood === item ? undefined : item)}
                style={[styles.mood, mood === item && { backgroundColor: color.selected }]}>
                <Text style={{ fontSize: 32 }}>{moodIcons[index]}</Text>
                <Label size={13} tint={color.muted}>{item}</Label>
              </Pressable>)}
            </View>
          </View>
          {stats()}
          <View style={[styles.inline, { marginTop: 22, marginBottom: 14, gap: 10 }]}>
            <Artwork name="reflectionPencil" />
            <View style={{ flex: 1 }}>
              <Label face={font.medium} tint={color.burnt}>How did today’s session go?</Label>
              <Label size={13} tint={color.muted}>Take a moment to reflect on your progress.</Label>
            </View>
          </View>
          <TextInput accessibilityLabel="Reflection" placeholder="Write a quick reflection..." placeholderTextColor="#9B9180"
            multiline maxLength={1000} value={reflection} onChangeText={setReflectionText}
            style={[styles.field, { height: 76, borderColor: color.line, textAlignVertical: 'top' }]} />
          <Button title="Save" compact disabled={busy} onPress={() => void save(setReflection(habit, activeDay, mood, reflection), 'home')}
            style={{ width: 102, minHeight: 45, alignSelf: 'center', marginTop: 54 }} />
        </>}
        {screen === 'streak' && <>
          {habit ? <>
            <Label face={font.serif} size={24}>{habit.name}</Label>
            <View style={{ marginVertical: 20 }}>{stats()}</View>
            {progressBar()}
            {day >= 1 && day <= DAYS && <>
              <Button title={currentCheck ? 'Review today’s check-in' : 'Complete Day ' + day}
                onPress={openCheckIn} style={{ marginTop: 24 }} />
              {currentCheck && currentCheck.status !== 'later' &&
                <Button title="View today’s reflection" onPress={() => openReflection(today)} style={{ marginTop: 12 }} />}
            </>}
            {day < 1 && <Label style={{ marginTop: 20 }}>Starts {displayDate(habit.startDate)}</Label>}
          </> : <Label>Start your first habit to track your streak.</Label>}
        </>}
        {screen === 'rewards' && (habit ? rewardStrip() : <Label>Your Day 21 reward will appear here.</Label>)}
        {screen === 'profile' && <>
          <Label face={font.serif} size={24}>Abby</Label>
          <Label tint={color.muted}>Habit 21</Label>
        </>}
        {error !== '' && <Label tint={color.burnt} style={{ marginTop: 12 }}>{error}</Label>}
      </ScrollView>
      {showingNav && <View style={styles.nav}>
        {navItem(home ? 'home' : 'homeOff', 'Home', 'home', home)}
        {navItem(['checkin', 'reflection', 'streak'].includes(screen) ? 'streakOn' : 'flame',
          'Streak', 'streak', ['checkin', 'reflection', 'streak'].includes(screen))}
        <Pressable accessibilityRole="button" accessibilityLabel={habit ? 'Open today’s habit' : 'Add habit'}
          onPress={() => habit ? openCheckIn() : navigate('category')}
          style={[styles.plus, adding && { backgroundColor: color.burnt }]}>
          <Artwork name="plus" />
        </Pressable>
        {navItem('gift', 'Rewards', 'rewards', screen === 'rewards')}
        {navItem('profile', 'Profile', 'profile', screen === 'profile')}
      </View>}
      <Modal visible={Boolean(picker)} transparent animationType="slide" onRequestClose={() => setPicker(undefined)}>
        <View style={styles.overlay}>
          <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}>
            <View style={styles.row}>
              <Pressable accessibilityRole="button" onPress={() => setPicker(undefined)} hitSlop={8}><Label tint={color.muted}>Cancel</Label></Pressable>
              <Label face={font.serif} size={20}>{picker === 'date' ? 'Start Date' : 'Reminder Time'}</Label>
              <Pressable accessibilityRole="button" onPress={acceptPicker} hitSlop={8}><Label tint={color.burnt} face={font.strong}>Done</Label></Pressable>
            </View>
            {picker && <Picker mode={picker} value={pickerValue} onChange={setPickerValue} />}
            {error !== '' && <Label tint={color.burnt}>{error}</Label>}
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

export default function App() {
  return <SafeAreaProvider><AppContent /></SafeAreaProvider>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.cream },
  center: { alignItems: 'center', justifyContent: 'center', gap: 14 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  header: { height: 80, alignItems: 'center', justifyContent: 'center', paddingTop: 6 },
  homeHeader: { height: 90, paddingTop: 0 },
  avatar: { position: 'absolute', right: 32, height: 44, justifyContent: 'center' },
  back: { position: 'absolute', left: 17, width: 38, height: 44, alignItems: 'center', justifyContent: 'center' },
  content: { flexGrow: 1, paddingHorizontal: 24, paddingTop: 8, paddingBottom: 24, width: '100%', maxWidth: 560, alignSelf: 'center' },
  spacer: { flexGrow: 1, minHeight: 38 },
  button: { minHeight: 56, backgroundColor: color.orange, borderRadius: 12, alignItems: 'center', justifyContent: 'center', padding: 10 },
  compact: { minHeight: 51, borderRadius: 8 },
  buttonArrow: { position: 'absolute', right: 28 },
  firstButton: { alignSelf: 'center', width: '100%', maxWidth: 295, marginBottom: 14 },
  hero: { minHeight: 268, paddingVertical: 21, backgroundColor: color.white, borderRadius: 16, alignItems: 'center', gap: 10 },
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, height: 78, gap: 2 },
  navItem: { width: 60, minHeight: 44, alignItems: 'center', justifyContent: 'center', gap: 4 },
  plus: { width: 56, height: 56, borderRadius: 28, backgroundColor: color.sage, alignItems: 'center', justifyContent: 'center' },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 20, marginTop: 4 },
  category: { flexBasis: '47%', flexGrow: 1, minHeight: 100, borderRadius: 14, backgroundColor: color.white, paddingVertical: 11, paddingHorizontal: 19 },
  field: { minHeight: 52, borderWidth: 1.5, borderColor: color.sage, backgroundColor: color.white, borderRadius: 10, paddingHorizontal: 13, paddingVertical: 12, fontFamily: font.normal, color: color.olive, fontSize: 14 },
  why: { marginTop: 124, borderRadius: 8, backgroundColor: color.white, padding: 10, minHeight: 69, flexDirection: 'row', alignItems: 'center' },
  rewardGrid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 18 },
  idea: { flexBasis: '47%', flexGrow: 1, minHeight: 53, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 13, backgroundColor: color.white },
  commitCard: { backgroundColor: color.summary, paddingHorizontal: 14, paddingVertical: 18, borderRadius: 14, minHeight: 252 },
  categoryPill: { backgroundColor: color.burnt, paddingHorizontal: 23, paddingVertical: 5, borderRadius: 24 },
  commitReward: { marginTop: 8, marginBottom: 17, borderTopWidth: 1, borderBottomWidth: 1, borderColor: color.olive, paddingVertical: 20 },
  summaryHome: { backgroundColor: color.summary, borderRadius: 14, padding: 18, paddingTop: 16, paddingBottom: 27 },
  badge: { backgroundColor: color.white, alignSelf: 'flex-end', borderRadius: 24, paddingHorizontal: 14, paddingVertical: 5, marginBottom: 4 },
  daily: { minHeight: 61, justifyContent: 'center', borderRadius: 6, paddingHorizontal: 10, gap: 4, backgroundColor: color.white },
  dots: { flexDirection: 'row', gap: 2 },
  dot: { flex: 1, aspectRatio: 1, borderRadius: 20, backgroundColor: color.line },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 92, paddingHorizontal: 19, paddingVertical: 14, backgroundColor: color.white, borderColor: color.line, borderWidth: 1, borderRadius: 14 },
  selectedOption: { backgroundColor: color.selected, borderColor: color.burnt, borderWidth: 1.5 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: color.line, justifyContent: 'center', alignItems: 'center' },
  rewardStrip: { backgroundColor: color.line, minHeight: 67, borderRadius: 12, paddingHorizontal: 20, paddingVertical: 10, gap: 6, justifyContent: 'center' },
  streakCard: { borderRadius: 14, backgroundColor: color.white, minHeight: 75, paddingVertical: 16, paddingHorizontal: 20 },
  streakLine: { backgroundColor: color.olive, borderRadius: 10, height: 6 },
  stat: { flex: 1, minHeight: 72, alignItems: 'center', justifyContent: 'center', backgroundColor: '#EAE8E0', borderColor: '#B0AEA9', borderWidth: 1, borderRadius: 14 },
  mood: { alignItems: 'center', gap: 4, borderRadius: 8, padding: 4 },
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: '#40371D50' },
  sheet: { backgroundColor: color.cream, padding: 20, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
});
