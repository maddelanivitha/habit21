import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ActivityIndicator, AppState, Image, KeyboardAvoidingView, Modal, Platform, Pressable,
  ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View, type StyleProp, type TextStyle, type ViewStyle,
} from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { art } from './src/art';
import { icons } from './src/icons';
import {
  dayKey, dayNumber, DAYS, getProgress, habitDuration, localDate, MAX_DAYS, moods, readHabits, setCheckIn, setReflection,
  HABITS_KEY, STORAGE_KEY, timeKey, type Category, type Habit, type Mood, type Status,
} from './src/habit';
import Picker from './src/Picker';
import { chooseProfilePhoto } from './src/profilePhoto';
import { clearHabitReminders, scheduleReminders } from './src/reminders';
import { emptyProfile, FEEDBACK_KEY, PROFILE_KEY, readProfile, validateProfile, type Profile } from './src/profile';

const previewMode = process.env.EXPO_PUBLIC_HABIT21_PREVIEW;
const previewStart = previewMode === 'profile' ? 'personal' : 'category';
const isPreview = previewMode === '1' || previewMode === 'profile';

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
  ['Finance', 'Save, budget, track spending', 'wallet'],
  ['Growth', 'Journal, goals, reflect', 'chart'],
  ['Custom', 'Build your own habit', 'pencil'],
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
const introSlides = [
  ['Start with 21 days', 'Choose 21 days or set a goal that fits your routine.', 'introCalendar', 335, 280],
  ['Try hard. Reward yourself.', 'You choose your habit. You choose your reward. Reach your goal to unlock it.', 'introReward', 324, 294],
  ['Habit + Reward = Completeness.', 'Simple. Personal. Built for people who actually want to finish what they start.', 'introTogether', 355, 298],
] as const;

const helpItems = [
  ['How to track habits?', 'Open Home, tap Complete Day, then choose how today went. Your check-ins show up in Streak and your reflections in Journal.'],
  ['How to set reminders?', 'Choose a daily reminder time when you create your habit. On iPhone, allow notifications when prompted.'],
  ['How to earn rewards?', 'Choose a personal reward when you create your habit. Log completed days to reach each habit’s reward. Milestone badges track your progress across habits.'],
  ['Account & Privacy', 'Your profile, habits, and check-ins are saved on this device. Use Profile to edit your details or delete your data.'],
] as const;

const milestones = [
  ['Seed Badge', 'Complete 21 days', 21],
  ['Spark Badge', 'Complete a 2nd habit', Infinity],
  ['Force Badge', 'Complete a 3rd habit', Infinity],
  ['Edge Badge', 'Complete 10 days', 10],
  ['Icon Badge', 'Complete 60 days', 60],
  ['Legacy Badge', 'Complete 100 days', 100],
] as const;

type Screen = 'welcome' | 'intro' | 'begin' | 'personal' | 'editProfileDetails' | 'email' | 'phone' | 'help' | 'feedback' | 'delete' | 'journal' | 'home' | 'category' | 'details' | 'reward' | 'commit' | 'checkin' | 'reflection' | 'streak' | 'rewards' | 'profile';
type Art = keyof typeof art | keyof typeof icons;

function Label({ children, size = 15, face = font.normal, tint = color.olive, style }: {
  children: ReactNode; size?: number; face?: string; tint?: string; style?: StyleProp<TextStyle>;
}) {
  return <Text style={[{ fontFamily: face, fontSize: size, color: tint }, style]}>{children}</Text>;
}

function Artwork({ name, width = 24, height = width, tint }: {
  name: Art; width?: number; height?: number; tint?: string;
}) {
  if (name in icons) {
    const Icon = icons[name as keyof typeof icons];
    const iconColor = ['plus', 'arrow'].includes(name) ? color.white
      : ['badge', 'milestoneGift', 'fire', 'streakOn'].includes(name) ? color.burnt : color.olive;
    return <Icon width={width} height={height} color={tint ?? iconColor} strokeWidth={1.9} accessible={false} />;
  }
  return <Image source={art[name as keyof typeof art]} resizeMode="contain" style={{ width, height }} accessible={false} />;
}

function ProfilePhoto({ photo, small = false }: { photo?: string; small?: boolean }) {
  const size = small ? 43 : 71;
  if (!photo) return <Artwork name={small ? 'avatar' : 'profilePortrait'} width={size} height={small ? 38 : 67} />;
  return <Image source={{ uri: photo }} resizeMode="cover" accessible={false}
    style={{ width: size, height: size, borderRadius: size / 2 }} />;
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

function Field({ label, value, placeholder, onChange, onPress, icon, keyboardType = 'default' }: {
  label: string; value: string; placeholder: string; onChange?: (value: string) => void;
  onPress?: () => void; icon?: Art; keyboardType?: 'default' | 'phone-pad' | 'email-address' | 'number-pad';
}) {
  return <View style={{ gap: 3 }}>
    <Label size={12} tint={color.orange}>{label}</Label>
    {onChange ? (
      <TextInput accessibilityLabel={label} placeholder={placeholder} placeholderTextColor="#A5A193"
        value={value} onChangeText={onChange} keyboardType={keyboardType}
        autoCapitalize={keyboardType === 'default' ? 'sentences' : 'none'} maxLength={100} returnKeyType="done" style={styles.field} />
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
  const { width, fontScale } = useWindowDimensions();
  const [loaded, fontError] = useFonts(fonts);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [selectedHabitId, setSelectedHabitId] = useState<string>();
  const habit = habits.find(item => item.id === selectedHabitId) ?? habits[0];
  const duration = habitDuration(habit);
  const [durationDraft, setDurationDraft] = useState(String(DAYS));
  const habitsRef = useRef<Habit[]>([]);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [screen, setScreen] = useState<Screen>('welcome');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileDraft, setProfileDraft] = useState<Profile>(emptyProfile);
  const [emailConfirmation, setEmailConfirmation] = useState('');
  const [introIndex, setIntroIndex] = useState(0);
  const [weekOffset, setWeekOffset] = useState(0);
  const [journalLimit, setJournalLimit] = useState(30);
  const [rewardTab, setRewardTab] = useState<'gifts' | 'badges'>('gifts');
  const [expandedHelp, setExpandedHelp] = useState<number>();
  const [feedback, setFeedback] = useState('');
  const [deleteInput, setDeleteInput] = useState('');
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
    if (isPreview) {
      setScreen(previewStart);
      setReady(true);
      return;
    }
    try {
      const [habitValue, legacyValue, profileValue] = await Promise.all([
        AsyncStorage.getItem(HABITS_KEY), AsyncStorage.getItem(STORAGE_KEY), AsyncStorage.getItem(PROFILE_KEY),
      ]);
      const saved = readHabits(habitValue, legacyValue);
      const savedProfile = readProfile(profileValue);
      habitsRef.current = saved;
      setHabits(saved);
      setProfile(savedProfile);
      setProfileDraft(savedProfile ?? emptyProfile);
      setScreen(savedProfile ? 'home' : saved.length ? 'personal' : 'welcome');
      if (saved.length && Platform.OS === 'ios') {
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
    const subscription = AppState.addEventListener('change', state => {
      if (state !== 'active') return;
      refresh();
      if (!isPreview && !saving.current && habitsRef.current.length && Platform.OS === 'ios') {
        void scheduleReminders(habitsRef.current).catch(() => setNotice('Reminders could not be refreshed.'));
      }
    });
    const timer = setInterval(refresh, 30_000);
    return () => { subscription.remove(); clearInterval(timer); };
  }, []);

  function navigate(next: Screen) {
    if (next === 'journal') setJournalLimit(30);
    setError('');
    setScreen(next);
  }

  function editProfile(next: Screen) {
    setProfileDraft(profile ?? emptyProfile);
    setEmailConfirmation('');
    navigate(next);
  }

  async function saveProfile(next: Screen) {
    if (saving.current) return;
    const result = validateProfile(profileDraft);
    if ('error' in result) return setError(result.error);
    if (screen === 'email' && result.profile.email !== emailConfirmation.trim()) {
      return setError('The email addresses must match.');
    }
    saving.current = true;
    setBusy(true);
    try {
      if (!isPreview) await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(result.profile));
      setProfile(result.profile);
      navigate(next);
    } catch {
      setError('Couldn’t save your profile. Try again.');
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  async function updatePhoto(remove = false) {
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    setError('');
    try {
      const photo = remove ? undefined : await chooseProfilePhoto();
      if (!remove && !photo) return;
      setProfileDraft(draft => ({ ...draft, photo }));
    } catch {
      setError('Couldn’t update your photo. Try another image.');
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  async function saveFeedback() {
    if (!feedback.trim() || saving.current) return;
    saving.current = true;
    setBusy(true);
    try {
      if (!isPreview) await AsyncStorage.setItem(FEEDBACK_KEY, feedback.trim());
      setError(isPreview ? 'Feedback saved for this preview.' : 'Feedback saved on this device.');
    } catch {
      setError('Couldn’t save your feedback. Try again.');
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  async function deleteData() {
    if (deleteInput !== 'DELETE' || saving.current) return;
    saving.current = true;
    setBusy(true);
    try {
      if (!isPreview) {
        await clearHabitReminders();
        await AsyncStorage.multiRemove([HABITS_KEY, STORAGE_KEY, PROFILE_KEY, FEEDBACK_KEY]);
      }
      habitsRef.current = [];
      setHabits([]);
      setSelectedHabitId(undefined);
      setDurationDraft(String(DAYS));
      setProfile(null);
      setProfileDraft(emptyProfile);
      setName('');
      setReward('');
      setStartDate('');
      setReminder('');
      setNotice('');
      setFeedback('');
      setDeleteInput('');
      setWeekOffset(0);
      setRewardTab('gifts');
      setIntroIndex(0);
      navigate(isPreview ? previewStart : 'welcome');
    } catch {
      setError('Couldn’t delete your data. Try again.');
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  async function save(next: Habit, destination: Screen, afterSave?: (habits: Habit[]) => void) {
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    setError('');
    try {
      const current = habitsRef.current;
      const updated = current.some(item => item.id === next.id)
        ? current.map(item => item.id === next.id ? next : item)
        : [...current, next];
      if (!isPreview) await AsyncStorage.setItem(HABITS_KEY, JSON.stringify(updated));
      habitsRef.current = updated;
      setHabits(updated);
      setSelectedHabitId(next.id);
      afterSave?.(updated);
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

  function addHabit() {
    setName('');
    setStartDate('');
    setReminder('');
    setReward('');
    setDurationDraft(String(DAYS));
    navigate('category');
  }

  function reviewDetails() {
    if (!name.trim()) return setError('Enter your habit name.');
    if (!startDate || startDate < dayKey(new Date())) return setError('Choose today or a future start date.');
    if (!reminder) return setError('Set a daily reminder time.');
    if (!/^\d+$/.test(durationDraft) || Number(durationDraft) < 1 || Number(durationDraft) > MAX_DAYS) {
      return setError(`Choose a duration between 1 and ${MAX_DAYS} days.`);
    }
    navigate('reward');
  }

  function commit() {
    if (startDate < dayKey(new Date())) {
      navigate('details');
      setError('Choose today or a future start date.');
      return;
    }
    const next: Habit = {
      id: Date.now().toString(36) + '-' + Math.random().toString(36).slice(2),
      duration: Number(durationDraft), category, name: name.trim(), startDate, reminderTime: reminder,
      reward: reward.trim(), checkIns: {},
    };
    void save(next, 'home', updated => {
      if (!isPreview && Platform.OS === 'ios') {
        void scheduleReminders(updated, true).then(active => {
          if (!active) setNotice('Your reminder time is saved. Allow Habit 21 notifications in iOS Settings to receive alerts.');
        }).catch(() => setNotice('Your reminder time is saved. Alerts could not be scheduled.'));
      }
    });
  }

  function openCheckIn(date = dayKey(new Date())) {
    if (!habit) return addHabit();
    const day = dayNumber(habit.startDate, date);
    if (date > dayKey(new Date()) || day < 1 || day > duration) return navigate('streak');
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
    if (dayKey(new Date()) < activeDay) {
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
  const showingNav = ['home', 'category', 'commit', 'checkin', 'reflection', 'streak', 'rewards', 'profile'].includes(screen);
  const adding = ['category', 'details', 'reward', 'commit'].includes(screen);
  const home = screen === 'home';
  const pageTitles: Partial<Record<Screen, string>> = {
    rewards: 'Rewards', profile: 'Profile', editProfileDetails: 'Edit Profile', email: 'Email', phone: 'Phone',
    help: 'Help', feedback: 'Feedback', delete: 'Delete Account', journal: 'Journal', personal: 'Your profile',
  };
  const title = adding ? 'Habit' : pageTitles[screen] ?? 'Streak';
  const firstName = profile?.name.split(/\s+/)[0];
  const onboarding = ['welcome', 'intro', 'begin'].includes(screen);
  const dashboard = screen === 'streak' || screen === 'rewards';
  const completed = progress?.completed ?? 0;
  const remaining = duration - completed;
  const habitResults = habits.map(item => ({
    completed: Object.values(item.checkIns).filter(entry => entry.status === 'yes').length,
    duration: habitDuration(item),
  }));
  const bestTotal = Math.max(0, ...habitResults.map(item => item.completed));
  const finishedHabits = habitResults.filter(item => item.completed >= item.duration).length;
  const [slideTitle, slideText, slideArt, slideWidth, slideHeight] = introSlides[introIndex];
  const weekStart = localDate(today);
  weekStart.setDate(weekStart.getDate() - weekStart.getDay() + weekOffset * 7);
  const weekDays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(weekStart);
    date.setDate(date.getDate() + index);
    return date;
  });
  const lastDay = weekDays[6];
  const compactDate = (date: Date) => date.toLocaleDateString('en-US', {
    month: 'short', day: 'numeric',
    year: weekStart.getFullYear() !== lastDay.getFullYear() ? 'numeric' : undefined,
  });
  const weekRange = compactDate(weekStart) + ' – ' + (
    weekStart.getMonth() === lastDay.getMonth() ? lastDay.getDate() : compactDate(lastDay)
  );
  const dashboardContentWidth = Math.min(width, 560) - 48;
  const milestoneColumns = dashboardContentWidth >= 310 * fontScale ? 3 : 2;
  const milestoneWidth = Math.floor((dashboardContentWidth - (milestoneColumns - 1) * 10) / milestoneColumns);
  const journalEntries = progress?.days.filter(item => {
    return Boolean(habit?.checkIns[item.key]);
  }) ?? [];

  function goBack() {
    const previous: Partial<Record<Screen, Screen>> = {
      details: 'category', reward: 'details', commit: 'reward', reflection: 'streak',
      editProfileDetails: 'profile', email: 'profile', phone: 'profile', help: 'profile', feedback: 'profile',
      delete: 'profile', journal: 'streak', personal: 'begin',
    };
    navigate(previous[screen] ?? 'home');
  }

  function navItem(icon: Art, text: string, target: Screen, active: boolean) {
    return <Pressable accessibilityRole="button" accessibilityLabel={text} onPress={() => navigate(target)}
      style={styles.navItem}>
      <Artwork name={icon} tint={active ? color.burnt : color.sage} />
      <Label face={font.nav} size={10} tint={active ? color.burnt : color.sage} style={{ textAlign: 'center' }}>{text}</Label>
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
        <Label size={12} tint={color.orange}>{Math.round(completed / duration * 100)} %</Label>
      </View>
      {duration > DAYS
        ? <View style={styles.meter}><View style={[styles.meterFill, { width: `${completed / duration * 100}%` }]} /></View>
        : <View style={styles.dots} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {progress?.days.map(({ index, status, key }) => <View key={key} style={[
          styles.dot, status === 'yes' && { backgroundColor: color.burnt },
          status === 'missed' && { backgroundColor: color.sage },
          index + 1 === day && !status && { backgroundColor: color.white, borderWidth: 1.5, borderColor: color.orange },
        ]} />)}
      </View>}
    </View>;
  }

  function photoControls(photo?: string) {
    const label = photo ? 'Change profile photo' : 'Choose profile photo';
    return <View style={{ alignItems: 'center', gap: 5 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={busy} onPress={() => void updatePhoto()}
        style={{ alignItems: 'center', gap: 8, padding: 5 }}>
        <ProfilePhoto photo={photo} />
        <Label size={14} face={font.strong} tint={color.burnt}>{label}</Label>
      </Pressable>
      {photo && <Pressable accessibilityRole="button" disabled={busy} onPress={() => void updatePhoto(true)} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 10 }}>
        <Label size={13} tint={color.muted}>Remove photo</Label>
      </Pressable>}
    </View>;
  }

  function rowAction(label: string, onPress: () => void, destructive = false) {
    return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={[styles.row, styles.profileRow]}>
      <Label size={16} tint={destructive ? '#BB3737' : color.olive}>{label}</Label>
      <Label size={23} tint={color.sage}>›</Label>
    </Pressable>;
  }

  function rewardProgress() {
    return <View style={styles.dashboardCard}>
      <Label size={14}>Your Reward</Label>
      <View style={[styles.row, { gap: 10, marginTop: 12 }]}>
        <Label tint={color.muted} style={{ flex: 1 }}>{habit?.reward ?? 'Choose a reward when you start'}</Label>
        {!!habit && <Label size={13} tint={color.burnt}>{remaining ? remaining + ' days to go' : 'Reward unlocked'}</Label>}
      </View>
      <View style={styles.meter}>
        <View style={[styles.meterFill, { width: `${completed / duration * 100}%` }]} />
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
      {isPreview && <Label size={12} tint={color.burnt}
        style={{ textAlign: 'center', paddingVertical: 7, paddingHorizontal: 16, backgroundColor: color.selected }}>
        Setup preview · Changes last until you reload
      </Label>}
      {!onboarding && <View style={[styles.header, home && styles.homeHeader, dashboard && styles.dashboardHeader]}>
        {home
          ? <Artwork name="logo" width={138} height={68} />
          : dashboard ? <Label size={30}>{title}</Label> : <>
            <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={goBack} hitSlop={8} style={styles.back}>
              <Artwork name="back" width={22} height={22} />
            </Pressable>
            <Label face={font.serif} size={24}>{title}</Label>
          </>}
        {!dashboard && !['profile', 'personal', 'editProfileDetails', 'email', 'phone', 'help', 'feedback', 'delete'].includes(screen) &&
          <Pressable accessibilityRole="button" accessibilityLabel="Open profile"
            onPress={() => navigate('profile')} style={styles.avatar}>
            <ProfilePhoto photo={profile?.photo} small />
          </Pressable>}
      </View>}
      <ScrollView key={screen + (screen === 'intro' ? introIndex : '')} style={{ flex: 1 }} keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, ['checkin', 'reflection'].includes(screen) && { paddingHorizontal: 20 }]}>
        {(screen === 'welcome' || screen === 'begin') && <>
          <View style={{ flex: 5, minHeight: 100 }} />
          <View style={styles.center}>
            <Artwork name="introLogo" width={266} height={124} />
            <Label size={15} tint={color.burnt} style={{ textAlign: 'center', marginTop: -21 }}>
              Build any habit in 21 days. <Label size={15} tint={color.orange}>Earn your reward.</Label>
            </Label>
          </View>
          <View style={{ flex: 4, minHeight: 70 }} />
          <Button title={screen === 'welcome' ? 'Continue' : 'Get Started'} dark
            onPress={() => navigate(screen === 'welcome' ? 'intro' : 'personal')}
            style={{ width: 175, alignSelf: 'center', marginBottom: 100 }} />
        </>}
        {screen === 'intro' && <>
          <View style={{ marginTop: 84 }}>
            <Label face={font.italic} size={40} style={{ lineHeight: 47 }}>{slideTitle}</Label>
            <Label size={14} style={{ marginTop: 4 }}>{slideText}</Label>
          </View>
          <View style={[styles.center, { flex: 1, minHeight: 300, marginVertical: 18 }]}>
            <Image source={art[slideArt]} resizeMode="contain" accessible={false}
              style={{ width: '100%', maxWidth: slideWidth, height: slideHeight }} />
          </View>
          <View style={styles.introDots} accessibilityLabel={`Page ${introIndex + 1} of 3`}>
            {introSlides.map((_, index) => <View key={index} style={[styles.introDot,
              { backgroundColor: introIndex === index ? color.sage : color.burnt }]} />)}
          </View>
          <View style={[styles.row, { marginBottom: 28 }]}>
            <Pressable accessibilityRole="button" onPress={() => introIndex ? setIntroIndex(introIndex - 1) : navigate('welcome')}
              style={{ padding: 10 }}><Label tint={color.muted}>Back</Label></Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Next" style={styles.introNext}
              onPress={() => introIndex === introSlides.length - 1 ? navigate('begin') : setIntroIndex(introIndex + 1)}>
              <Artwork name="arrow" width={20} />
            </Pressable>
          </View>
        </>}
        {screen === 'personal' && <>
          <View style={{ alignItems: 'center', marginBottom: 26 }}>
            {photoControls(profileDraft.photo)}
          </View>
          <Heading title="Make it yours" subtitle="Add your name and any contact details you want on your profile." />
          <View style={{ gap: 15 }}>
            <Field label="Your name" placeholder="Enter your name" value={profileDraft.name}
              onChange={value => setProfileDraft({ ...profileDraft, name: value })} />
            <Field label="Email (optional)" placeholder="Enter your email" value={profileDraft.email} keyboardType="email-address"
              onChange={value => setProfileDraft({ ...profileDraft, email: value })} />
            <Field label="Phone (optional)" placeholder="Enter your phone number" value={profileDraft.phone} keyboardType="phone-pad"
              onChange={value => setProfileDraft({ ...profileDraft, phone: value })} />
          </View>
          <Button title="Save and continue" disabled={busy} onPress={() => void saveProfile('home')} style={{ marginTop: 36 }} />
        </>}
        {habits.length > 1 && ['home', 'streak', 'journal', 'rewards'].includes(screen) &&
          <View style={{ marginBottom: 14, gap: 8 }}>
            <Label size={13} face={font.strong}>Your habits</Label>
            <View style={styles.habitSelector}>
              {habits.map(item => <Pressable key={item.id} accessibilityRole="button"
                accessibilityState={{ selected: item.id === habit?.id }}
                onPress={() => { setSelectedHabitId(item.id); setWeekOffset(0); setJournalLimit(30); }}
                style={[styles.habitChip, item.id === habit?.id && { backgroundColor: color.burnt }]}>
                <Label size={13} tint={item.id === habit?.id ? color.white : color.olive}>{item.name}</Label>
              </Pressable>)}
            </View>
          </View>}
        {home && !habit && <>
          <View style={{ marginTop: 20, marginBottom: 17 }}>
            <Label face={font.greeting} size={32} style={{ lineHeight: 38 }}>{firstName ? `Hi, ${firstName}.` : 'Welcome.'}</Label>
            <Label face={font.subtitle} size={13} tint={color.orange}>Ready to build your first habit</Label>
          </View>
          <View style={styles.hero}>
            <Artwork name="hero" width={180} height={177} />
            <Label face={font.italic} size={15} style={{ textAlign: 'center', lineHeight: 20 }}>
              {'Begin today.\nReward yourself when you reach your goal.'}
            </Label>
          </View>
          <View style={styles.spacer} />
          <Button title="Start my first habit" onPress={addHabit} style={styles.firstButton} />
        </>}
        {home && habit && <>
          <View style={{ marginTop: 14, marginBottom: 32 }}>
            <Label face={font.greeting} size={32} style={{ lineHeight: 38 }}>{firstName ? `Hi, ${firstName}!` : 'Welcome back!'}</Label>
            <Label face={font.subtitle} size={13} tint={color.orange}>
              {day < 1 ? 'Your journey starts ' + displayDate(habit.startDate, true)
                : day > duration ? 'Your scheduled days have ended' : `Day ${day} of your journey to build a better you`}
            </Label>
          </View>
          <View style={styles.summaryHome}>
            <View style={styles.badge}><Label size={10} face={font.strong}>Day {Math.min(duration, Math.max(1, day))} of {duration}</Label></View>
            <View style={styles.row}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Label size={12} tint={color.gray}>Today’s Habit</Label>
                <Label size={24} face={font.serif} style={{ marginTop: 5 }}>{habit.name}</Label>
              </View>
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
            <Button compact title={day < 1 ? 'View journey' : day > duration ? 'View progress'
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
              <Artwork name={icon} width={24} />
              <View style={{ marginTop: 8 }}>
                <Label face={font.strong}>{item}</Label>
                <Label size={11} tint={color.sage} style={{ marginTop: 2 }}>{caption}</Label>
              </View>
            </Pressable>)}
          </View>
        </>}
        {screen === 'details' && <>
          <Heading title="Name your Habit" subtitle="Set up your daily routine and choose how long to track it." />
          <View style={{ gap: 12 }}>
            <Field label="Habit Name" value={name} placeholder="Enter your Habit" onChange={setName} />
            <Field label="Start Date" value={displayDate(startDate)} placeholder="Choose a start date"
              icon="calendar" onPress={() => openPicker('date')} />
            <Field label="Reminder Time" value={displayTime(reminder)} placeholder="Set a daily reminder"
              icon="clock" onPress={() => openPicker('time')} />
            <Field label="Duration in days" value={durationDraft} placeholder="21" keyboardType="number-pad"
              onChange={setDurationDraft} />
          </View>
          <View style={styles.why}>
            <Artwork name="days" width={39} height={40} />
            <View style={{ flex: 1 }}>
              <Label size={13} tint={color.burnt} style={{ fontStyle: 'italic' }}>Why 21 days?</Label>
              <Label size={11} face={font.medium}>21 days is a strong starting point. Build your foundation, then decide how far you want to go.</Label>
            </View>
          </View>
          <Button title="Continue to reward" arrow onPress={reviewDetails} style={{ marginTop: 24 }} />
        </>}
        {screen === 'reward' && <>
          <Heading title="Set your reward" subtitle={`What will you earn after ${Number(durationDraft)} completed days?`} />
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
            onPress={() => reward.trim() ? navigate('commit') : setError('Enter or choose your reward.')} />
        </>}
        {screen === 'commit' && <>
          <Heading title="It’s time to commit." subtitle={`Lock in your habit for ${Number(durationDraft)} days.`} />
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
                <Label size={11} face={font.strong} tint={color.gray}>YOUR COMPLETION REWARD</Label></View>
              <Label size={18} face={font.serif} tint={color.burnt} style={{ marginTop: 10 }}>“{reward.trim()}”</Label>
            </View>
            <View style={[styles.row, { alignItems: 'flex-start', gap: 8 }]}>
              {([['START', displayDate(startDate, true)], ['REMINDER', displayTime(reminder)], ['DURATION', Number(durationDraft) + ' days']]).map(([tag, value]) =>
                <View key={tag} style={styles.commitDetail}>
                  <Label size={11} face={font.strong} style={styles.centerText}>{tag}</Label>
                  <Label size={13} tint={color.burnt} style={styles.centerText}>{value}</Label>
                </View>)}
            </View>
          </View>
          <View style={styles.commitSpacer} />
          <Button title="Let’s Begin Day 1" onPress={commit} disabled={busy} />
        </>}
        {screen === 'checkin' && habit && <>
          <Label face={font.serif} size={24}>{habit.name}</Label>
          <Label size={13} tint={color.muted}>Day {dayNumber(habit.startDate, activeDay)} of {duration}</Label>
          <Label size={17}>{activeDay === today ? 'Did you do it today?' : 'How did it go on ' + displayDate(activeDay, true) + '?'}</Label>
          <View accessibilityRole="radiogroup" style={{ gap: 16, marginTop: 26 }}>
            {responses.map(([id, item, caption]) => <Pressable key={id} accessibilityRole="radio"
              accessibilityState={{ checked: id === status }} onPress={() => { setStatus(id); setError(''); }}
              style={[styles.option, id === status && styles.selectedOption]}>
              <View style={[styles.radio, status && { borderColor: 'transparent' }]} />
              <View style={{ flex: 1, gap: 4 }}>
                <Label size={17} face={font.strong}>{activeDay !== today && id === 'missed' ? 'I missed that day' : item}</Label>
                <Label size={13} tint={color.muted}>{activeDay !== today && id === 'later' ? 'Leave this day incomplete for now' : caption}</Label>
              </View>
            </Pressable>)}
          </View>
          <View style={{ marginTop: 22 }}>{rewardStrip()}</View>
          <Button compact title={activeDay === today ? 'Log Today' : 'Save check-in'} onPress={logToday} disabled={busy} dark={Boolean(status)}
            style={{ marginTop: 42, marginHorizontal: 20 }} />
        </>}
        {screen === 'reflection' && habit && <>
          <View style={[styles.row, { gap: 10, marginBottom: 20 }]}>
            <View style={{ flex: 1 }}><Label size={24} face={font.serif}>{habit.name}</Label></View>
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
        {screen === 'streak' && <View style={{ gap: 20 }}>
          <View style={[styles.dashboardCard, styles.row]}>
            <View style={[styles.inline, { flex: 1, paddingRight: 12, gap: 16 }]}>
              <View style={styles.iconTile}><Artwork name="streakOn" /></View>
              <View style={{ flex: 1 }}>
                <Label face={font.strong}>{habit?.name ?? 'Your first habit'}</Label>
                {!habit && <Label size={13} tint={color.muted}>Your streak starts with your first check-in.</Label>}
              </View>
            </View>
            <Label size={42} face={font.bold} tint={color.burnt}>{progress?.current ?? 0}</Label>
          </View>
          <View style={{ gap: 8 }}>
            <Label size={14} face={font.medium}>Streak Calendar</Label>
            <View style={styles.calendarHeader}>
              <Pressable accessibilityRole="button" accessibilityLabel="Previous week"
                onPress={() => setWeekOffset(offset => offset - 1)} style={styles.smallTap}><Label size={22}>‹</Label></Pressable>
              <Label size={14} face={font.medium} style={styles.weekRange}>{weekRange}</Label>
              <Pressable accessibilityRole="button" accessibilityLabel="Next week"
                onPress={() => setWeekOffset(offset => offset + 1)} style={styles.smallTap}><Label size={22}>›</Label></Pressable>
            </View>
            <View testID="calendar-week" style={styles.calendarWeek}>
              {weekDays.map(date => {
                const key = dayKey(date);
                const entry = habit?.checkIns[key];
                const active = key === today;
                const mark = entry ? { yes: '✓', later: '·', missed: '×' }[entry.status] : ' ';
                const description = entry ? { yes: 'completed', later: 'not yet', missed: 'missed' }[entry.status] : 'no check-in';
                const weekdayLength = dashboardContentWidth >= 310 * fontScale ? 'short' : 'narrow';
                const scheduledDay = habit ? dayNumber(habit.startDate, key) : 0;
                const canLog = key <= today && scheduledDay >= 1 && scheduledDay <= duration;
                return <Pressable key={key} accessibilityRole="button" disabled={!canLog}
                  accessibilityState={{ disabled: !canLog, selected: active }} onPress={() => openCheckIn(key)} accessibilityLabel={`${displayDate(key)}${active ? ', today' : ''}, ${description}`}
                  style={[styles.calendarDay, active && { backgroundColor: color.burnt }]}>
                  <Label size={11} tint={active ? color.white : color.muted}>{date.toLocaleDateString('en-US', { weekday: weekdayLength })}</Label>
                  <Label size={15} tint={active ? color.white : color.olive}>{date.getDate()}</Label>
                  <Label size={13} face={font.bold} tint={active ? color.white : color.burnt}>{mark}</Label>
                </Pressable>;
              })}
            </View>
          </View>
          <View style={{ gap: 12 }}>
            <Label size={14}>Stats</Label>
            <View style={styles.dashboardGrid}>
              {([['Current', progress?.current], ['Best', progress?.best], ['Total', progress?.completed], ['Missed', progress?.missed]] as const)
                .map(([label, value]) => <View key={label} style={styles.dashboardTile}>
                  <Label size={12} tint={color.muted}>{label}</Label>
                  <Label size={26} face={font.strong}>{value ?? 0}</Label>
                </View>)}
            </View>
          </View>
          {rewardProgress()}
          <View style={{ gap: 12 }}>
            <View style={styles.row}>
              <Label size={14}>Journal</Label>
              <Pressable accessibilityRole="button" onPress={() => navigate('journal')} style={{ padding: 5 }}>
                <Label size={13} tint={color.burnt}>View All</Label>
              </Pressable>
            </View>
            <View style={styles.dashboardCard}>
              <Label face={font.medium}>{journalEntries.length ? 'Latest reflection' : 'Your reflections start here'}</Label>
              <Label tint={color.muted} style={{ marginTop: 8 }}>
                {journalEntries.length && habit ? habit.checkIns[journalEntries.at(-1)!.key].reflection || 'Check-in saved'
                  : 'After a check-in, write a few words about how your habit felt.'}
              </Label>
            </View>
          </View>
          {!habit && <Button title="Start my first habit" dark onPress={addHabit} />}
          {habit && day >= 1 && day <= duration && <Button dark title={currentCheck ? 'Review today’s check-in' : 'Log Today'} onPress={() => openCheckIn()} />}
          {habit && day < 1 && <Label>Starts {displayDate(habit.startDate)}</Label>}
        </View>}
        {screen === 'journal' && <View style={{ gap: 16 }}>
          <View style={[styles.row, { padding: 12 }]}>
            <View style={{ flex: 1, maxWidth: 265, paddingRight: 12 }}>
              <Label tint={color.burnt}>{habit?.name ?? 'Your first habit'}</Label>
              <View style={styles.meter}><View style={[styles.meterFill, { width: `${completed / duration * 100}%` }]} /></View>
            </View>
            <View style={styles.inline}>
              <Label face={font.bold} size={24}>{progress?.current ?? 0}</Label><Artwork name="fire" />
            </View>
          </View>
          {journalEntries.length === 0 && <View style={[styles.dashboardCard, styles.center]}>
            <Artwork name="introCalendar" width={168} height={140} />
            <Label face={font.serif} size={22}>No check-ins yet</Label>
            <Label tint={color.muted} style={{ textAlign: 'center' }}>Your daily logs and reflections will appear here after you check in.</Label>
          </View>}
          {[...journalEntries].reverse().slice(0, journalLimit).map(({ index, key }) => {
            const entry = habit!.checkIns[key];
            return <Pressable key={key} accessibilityRole="button" onPress={() => openReflection(key)}
              style={[styles.dashboardCard, styles.row, { gap: 10 }]}>
              <View style={{ flex: 1 }}>
                <Label tint={color.burnt} face={font.medium}>Day {index + 1}</Label>
                <Label size={13}>{entry.reflection || entry.mood || ({ yes: 'Completed', later: 'Not yet', missed: 'Missed' })[entry.status]}</Label>
              </View>
              {entry.mood && <Text style={{ fontSize: 24 }}>{moodIcons[moods.indexOf(entry.mood)]}</Text>}
            </Pressable>;
          })}
          {journalEntries.length > journalLimit && <Button compact title="Show older check-ins"
            onPress={() => setJournalLimit(limit => limit + 30)} />}
        </View>}
        {screen === 'rewards' && <View style={{ gap: 22 }}>
          <View style={styles.tabs}>
            {(['gifts', 'badges'] as const).map(tab => <Pressable key={tab} accessibilityRole="tab"
              accessibilityState={{ selected: rewardTab === tab }} onPress={() => setRewardTab(tab)}
              style={[styles.tab, rewardTab === tab && { backgroundColor: color.burnt }]}>
              <Label tint={rewardTab === tab ? color.white : color.burnt} face={font.strong}>{tab === 'gifts' ? 'Rewards' : 'Badges'}</Label>
            </Pressable>)}
          </View>
          {rewardTab === 'gifts' ? <>
            {rewardProgress()}
            {!habit && <View style={[styles.dashboardCard, styles.center]}>
              <Artwork name="introTogether" width={178} height={149} />
              <Label face={font.serif} size={22}>Give yourself something to work toward</Label>
              <Button title="Start my first habit" onPress={addHabit} />
            </View>}
            <Label size={14}>Rewards from us</Label>
            <View style={styles.dashboardGrid}>
              {['Complete 21 days', 'Complete a 2nd habit', 'Complete a 3rd habit', 'Complete 30 days', 'Complete 60 days', 'Complete 100 days'].map((label, index) =>
                <View key={label} style={[styles.milestone, { width: milestoneWidth }]}>
                  <View style={styles.iconTile}><Artwork name="milestoneGift" width={20} /></View>
                  <Label size={12} face={font.strong} style={{ textAlign: 'center' }}>{label}</Label>
                  <Label size={11} tint={color.muted}>{[bestTotal >= DAYS, finishedHabits >= 2, finishedHabits >= 3, bestTotal >= 30, bestTotal >= 60, bestTotal >= 100][index] ? 'Milestone reached' : 'Locked'}</Label>
                </View>)}
            </View>
          </> : <>
            <View style={styles.dashboardCard}>
              <Label size={14}>Certification of Completion</Label>
              <View style={[styles.inline, { gap: 16, marginTop: 12 }]}>
                <View style={styles.iconTile}><Artwork name={habit && completed >= duration ? 'badge' : 'lock'} /></View>
                <Label style={{ flex: 1 }} tint={color.muted}>{habit && completed >= duration ? `${duration}-day habit completed` : `Complete ${duration} days to earn your certificate`}</Label>
              </View>
            </View>
            <Label size={14}>Badges</Label>
            <View style={styles.dashboardGrid}>
              {milestones.map(([badge, requirement, count]) => <View key={badge} style={[styles.milestone, { width: milestoneWidth }]}>
                <View style={styles.iconTile}><Artwork name="badge" width={22} /></View>
                <Label size={11} face={font.strong} tint={color.burnt} style={{ textAlign: 'center' }}>{badge.toUpperCase()}</Label>
                <Label size={12} tint={color.muted} style={{ textAlign: 'center' }}>{(badge === 'Spark Badge' ? finishedHabits >= 2 : badge === 'Force Badge' ? finishedHabits >= 3 : bestTotal >= count) ? 'Earned' : requirement}</Label>
              </View>)}
            </View>
          </>}
        </View>}
        {screen === 'profile' && <>
          <View style={styles.profileOverview}>
            <ProfilePhoto photo={profile?.photo} />
            <Label face={font.serif} size={25} style={{ textAlign: 'center' }}>{profile?.name}</Label>
          </View>
          <View style={styles.profileList}>
            {rowAction('Edit profile', () => editProfile('editProfileDetails'))}
            {rowAction('Email', () => editProfile('email'))}
            {rowAction('Phone', () => editProfile('phone'))}
            {rowAction('Help', () => { setExpandedHelp(undefined); navigate('help'); })}
            {rowAction('Feedback', () => {
              if (!isPreview) {
                void AsyncStorage.getItem(FEEDBACK_KEY).then(value => setFeedback(value ?? '')).catch(() => {});
              }
              navigate('feedback');
            })}
            {rowAction('Delete Account', () => { setDeleteInput(''); navigate('delete'); }, true)}
          </View>
        </>}
        {screen === 'editProfileDetails' && <>
          <View style={styles.profileOverview}>{photoControls(profileDraft.photo)}</View>
          <Field label="Name" placeholder="Enter your name" value={profileDraft.name}
            onChange={value => setProfileDraft({ ...profileDraft, name: value })} />
          <Button title="Save Changes" disabled={busy} onPress={() => void saveProfile('profile')} style={{ marginTop: 32 }} />
        </>}
        {screen === 'email' && <View style={{ gap: 16 }}>
          <Heading title="Update your Email Address" subtitle="Update the email saved in your profile on this device." />
          <View>
            <Label size={12}>Current Email</Label>
            <Label style={styles.savedValue}>{profile?.email || 'No email added'}</Label>
          </View>
          <Field label="New Email Address" placeholder="Enter new email" keyboardType="email-address"
            value={profileDraft.email} onChange={value => setProfileDraft({ ...profileDraft, email: value })} />
          <Field label="Confirm New Email Address" placeholder="Re-enter new email" keyboardType="email-address"
            value={emailConfirmation} onChange={setEmailConfirmation} />
          <Button title="Save Changes" disabled={busy} onPress={() => void saveProfile('profile')} style={{ marginTop: 95 }} />
        </View>}
        {screen === 'phone' && <View style={{ gap: 16 }}>
          <Heading title="Update Phone Number" subtitle="Enter the full number, including the country code if needed." />
          <View>
            <Label size={12}>Current Phone</Label>
            <Label style={styles.savedValue}>{profile?.phone || 'No phone added'}</Label>
          </View>
          <Field label="New Phone Number" placeholder="+1 555 019 0000" keyboardType="phone-pad"
            value={profileDraft.phone} onChange={value => setProfileDraft({ ...profileDraft, phone: value })} />
          <Button title="Save Phone" disabled={busy} onPress={() => void saveProfile('profile')} style={{ marginTop: 110 }} />
        </View>}
        {screen === 'help' && <View style={styles.profileList}>
          {helpItems.map(([question, answer], index) => <View key={question}>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: expandedHelp === index }}
              onPress={() => setExpandedHelp(expandedHelp === index ? undefined : index)} style={[styles.row, styles.profileRow]}>
              <Label>{question}</Label><Label tint={color.burnt}>{expandedHelp === index ? '−' : '+'}</Label>
            </Pressable>
            {expandedHelp === index && <Label tint={color.muted} style={{ padding: 18 }}>{answer}</Label>}
          </View>)}
        </View>}
        {screen === 'feedback' && <>
          <Heading title="Share your feedback" subtitle="Keep a note about what you’d like to improve. This draft stays on your device." />
          <TextInput accessibilityLabel="Feedback message" multiline maxLength={2000} value={feedback}
            onChangeText={value => { setFeedback(value); setError(''); }}
            placeholder="Write your feedback..." placeholderTextColor={color.muted}
            style={[styles.field, { minHeight: 138, textAlignVertical: 'top' }]} />
          <Button title="Save Feedback" disabled={busy || !feedback.trim()} onPress={() => void saveFeedback()} style={{ marginTop: 32 }} />
        </>}
        {screen === 'delete' && <>
          <Heading title="We are sad to see you go" subtitle="Your local profile, habit, and progress will be permanently deleted from this device." />
          <Field label="To confirm, type DELETE below" placeholder="Type DELETE" value={deleteInput} onChange={setDeleteInput} />
          <Button title="Delete Permanently" disabled={busy || deleteInput !== 'DELETE'} onPress={() => void deleteData()}
            style={{ marginTop: 80, backgroundColor: deleteInput === 'DELETE' ? '#BB3737' : color.muted }} />
          <Pressable accessibilityRole="button" onPress={() => navigate('profile')} style={{ alignSelf: 'center', padding: 16 }}>
            <Label tint={color.burnt}>Cancel and go back</Label>
          </Pressable>
        </>}
        {error !== '' && <Label tint={color.burnt} style={{ marginTop: 12 }}>{error}</Label>}
      </ScrollView>
      {showingNav && <View style={styles.nav}>
        {navItem(home ? 'home' : 'homeOff', 'Home', 'home', home)}
        {navItem(['checkin', 'reflection', 'streak'].includes(screen) ? 'streakOn' : 'flame',
          'Streak', 'streak', ['checkin', 'reflection', 'streak'].includes(screen))}
        <Pressable accessibilityRole="button" accessibilityLabel="Add habit"
          onPress={addHabit}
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
              <Pressable accessibilityRole="button" onPress={() => setPicker(undefined)} style={styles.pickerAction}>
                <Label tint={color.muted}>Cancel</Label>
              </Pressable>
              <Label face={font.serif} size={20} style={[styles.centerText, { flex: 1 }]}>
                {picker === 'date' ? 'Start Date' : 'Reminder Time'}
              </Label>
              <Pressable accessibilityRole="button" onPress={acceptPicker} style={[styles.pickerAction, { alignItems: 'flex-end' }]}>
                <Label tint={color.burnt} face={font.strong}>Done</Label>
              </Pressable>
            </View>
            {picker && <View style={styles.pickerBody}>
              <Picker mode={picker} value={pickerValue} onChange={setPickerValue} />
            </View>}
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
  habitSelector: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  habitChip: { maxWidth: '100%', backgroundColor: color.white, borderRadius: 18, paddingVertical: 10, paddingHorizontal: 14 },
  introDots: { flexDirection: 'row', justifyContent: 'center', gap: 4, marginBottom: 20 },
  introDot: { width: 10, height: 10, borderRadius: 5 },
  introNext: { width: 36, height: 36, borderRadius: 18, backgroundColor: color.olive, alignItems: 'center', justifyContent: 'center' },
  dashboardHeader: { alignItems: 'flex-start', paddingHorizontal: 24 },
  dashboardCard: { backgroundColor: color.white, borderRadius: 20, padding: 20 },
  iconTile: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: '#FFF1DB' },
  dashboardGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 },
  dashboardTile: { backgroundColor: color.white, borderRadius: 17, padding: 16, flexBasis: '48%', gap: 4 },
  calendarHeader: { flexDirection: 'row', alignItems: 'center', backgroundColor: color.white, borderRadius: 14 },
  weekRange: { flex: 1, textAlign: 'center' },
  calendarWeek: { flexDirection: 'row', alignItems: 'stretch', gap: 4 },
  calendarDay: { flex: 1, minWidth: 0, minHeight: 73, paddingVertical: 8, borderRadius: 20, alignItems: 'center', justifyContent: 'center', gap: 2, backgroundColor: color.white },
  smallTap: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  meter: { height: 9, borderRadius: 8, backgroundColor: color.line, overflow: 'hidden', marginTop: 10 },
  meterFill: { height: '100%', backgroundColor: color.orange, borderRadius: 8 },
  tabs: { padding: 3, flexDirection: 'row', gap: 4, borderRadius: 12, backgroundColor: color.white },
  tab: { flex: 1, padding: 9, borderRadius: 10, alignItems: 'center' },
  milestone: { minHeight: 110, alignItems: 'center', justifyContent: 'flex-start', padding: 10, gap: 6, backgroundColor: color.white, borderRadius: 15 },
  profileOverview: { alignItems: 'center', paddingVertical: 18, marginBottom: 16, gap: 9 },
  profileList: { backgroundColor: color.white, borderRadius: 18, overflow: 'hidden' },
  profileRow: { minHeight: 65, paddingHorizontal: 20, borderBottomColor: '#F4F2EE', borderBottomWidth: 1 },
  savedValue: { backgroundColor: color.white, borderRadius: 10, padding: 14, marginTop: 5 },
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
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, minHeight: 78, paddingVertical: 8, gap: 2 },
  navItem: { flex: 1, maxWidth: 60, minHeight: 44, alignItems: 'center', justifyContent: 'center', gap: 4 },
  plus: { width: 56, height: 56, borderRadius: 28, backgroundColor: color.sage, alignItems: 'center', justifyContent: 'center' },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 20, marginTop: 4 },
  category: { flexBasis: '47%', flexGrow: 1, minHeight: 100, borderRadius: 14, backgroundColor: color.white, paddingVertical: 11, paddingHorizontal: 19 },
  field: { minHeight: 52, borderWidth: 1.5, borderColor: color.sage, backgroundColor: color.white, borderRadius: 10, paddingHorizontal: 13, paddingVertical: 12, fontFamily: font.normal, color: color.olive, fontSize: 14 },
  why: { marginTop: 124, borderRadius: 8, backgroundColor: color.white, padding: 10, minHeight: 69, flexDirection: 'row', alignItems: 'center' },
  rewardGrid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 18 },
  idea: { flexBasis: '47%', flexGrow: 1, minHeight: 53, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 13, backgroundColor: color.white },
  centerText: { textAlign: 'center' },
  commitDetail: { flex: 1, minWidth: 0, gap: 5 },
  commitSpacer: { flexGrow: 1, minHeight: 24 },
  pickerAction: { width: 68, minHeight: 44, justifyContent: 'center' },
  pickerBody: { alignItems: 'center' },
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
