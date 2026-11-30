# Habit 21

An Expo SDK 58 iPhone app with illustrated onboarding, a personal profile, multiple habits with selectable durations, daily check-ins, a streak calendar, a reflection journal, and rewards. The screens use typography, colors, and artwork from the Habit 21 Figma UX page.

## Run on your iPhone

1. Install Node.js 24 LTS on your computer and Expo Go on your iPhone.
2. Extract the project ZIP. Open a terminal in the extracted folder containing `package.json` and run:

   ```sh
   npm ci
   npx expo start --go
   ```

3. Connect the computer and iPhone to the same Wi-Fi network. Scan the terminal QR code with the iPhone Camera and tap **Open in Expo Go**.
4. If Expo Go asks you to sign in, sign in to the same Expo account on your iPhone and in Terminal with `npx expo login`, then restart Expo. If the phone cannot reach Metro on Wi-Fi, try `npx expo start --go --tunnel` and scan the new QR code.

Expo Go on a physical iPhone supports the current Expo SDK. This project targets SDK 58. If Expo Go reports a version mismatch, use a matching native development build. On a Mac with Xcode, connect and unlock the iPhone, enable Developer Mode if prompted, and run `npx expo run:ios --device`. Select your iPhone and configure your Apple signing team in Xcode if prompted.

## Try Day 1

Follow the illustrated introduction, then enter your name and optionally your email and phone. Open Profile → Edit profile to update your name or choose, change, or remove your photo. Tap Save Changes to apply your edits. The app saves them on this device. Expo sign-in is only used by Expo Go.

Start your first habit or tap **+** to add another at any time. Select a category, enter a name, choose **today** as the start date, set a reminder, and choose 1–3,650 days. Enter a reward or choose a suggestion, then save and tap **Let’s Begin Day 1**.

On Home, tap **Complete Day 1**, choose a response, and tap **Log Today**. Add a mood and reflection, then save. Close and reopen the app. The habit and reward are still on Home, and **View today’s reflection** opens the saved entry after a completed check-in. A future start date opens check-ins on that date. **Not yet today** lets you return and update the same daily entry.

Allow notifications when prompted to receive local iOS reminders at the selected time during the selected period. iOS limits pending notifications. The app refreshes the next batch on launch or when it returns to the foreground. The habit, reward, check-ins, moods, and reflections are stored in AsyncStorage on the device.

Open **Streak** to select a habit, browse weekly check-ins, view stats, and read daily logs and saved reflections in **Journal**. **Rewards** shows your personal reward, progress, and badges. Feedback is saved as a local draft.

Each habit has its own calendar and journal. A date becomes available on that date, within that habit’s schedule. You can tap an eligible past date in the Streak calendar to enter or update its check-in. Future dates stay locked. Your personal reward unlocks when you’ve marked the chosen number of days complete.

## Preview setup from the start

Run `EXPO_PUBLIC_HABIT21_PREVIEW=profile npx expo start --go` and scan the new QR code. You’ll start at profile setup and can continue through Add Habit and Day 1. Use `EXPO_PUBLIC_HABIT21_PREVIEW=1` to start at the category picker instead. Preview changes last until you reload. Start the server with `npx expo start --go` to return to your saved profile and habit.

## Verify locally

```sh
npm run typecheck
npm test
npx expo export --platform ios --platform web
```

The browser build also runs with `npm run web`. It uses browser date and time inputs and browser storage for flow testing. iOS uses native pickers and notification scheduling.
