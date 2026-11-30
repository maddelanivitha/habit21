# Habit 21

An Expo SDK 58 iPhone app for starting one 21-day habit and logging the first daily check-in. The native screens use typography, colors, and artwork from the Habit 21 Figma UX page, including the Add Habit and Habit 1 flows.

## Run on your iPhone

1. Install Node.js 24 LTS on your computer and Expo Go on your iPhone.
2. Extract the project ZIP. Open a terminal in the extracted `habit-21` folder and run:

   ```sh
   npm ci
   npx expo start --go
   ```

3. Connect the computer and iPhone to the same Wi-Fi network. Scan the terminal QR code with the iPhone Camera and tap **Open in Expo Go**.
4. If the phone cannot reach Metro on Wi-Fi, try `npx expo start --go --tunnel` and scan the new QR code.

Expo Go on a physical iPhone supports the current Expo SDK. This project targets SDK 58. If Expo Go reports a version mismatch, use a matching native development build. On a Mac with Xcode, connect and unlock the iPhone, enable Developer Mode if prompted, and run `npx expo run:ios --device`. Select your iPhone and configure your Apple signing team in Xcode if prompted.

## Try Day 1

Start your first habit, select a category, enter a name, choose **today** as the start date, and set a reminder. Enter a reward or choose a suggestion, then save and tap **Let’s Begin Day 1**.

On Home, tap **Complete Day 1**, choose a response, and tap **Log Today**. Add a mood and reflection, then save. Close and reopen the app. The habit and reward are still on Home, and **View today’s reflection** opens the saved entry after a completed check-in. A future start date opens check-ins on that date. **Not yet today** lets you return and update the same daily entry.

Allow notifications when prompted to receive local iOS reminders at the selected time during the 21-day period. The habit, reward, check-ins, moods, and reflections are stored in AsyncStorage on the device.

## Verify locally

```sh
npm run typecheck
npm test
npx expo export --platform ios --platform web
```

The browser build also runs with `npm run web`. It uses browser date and time inputs and browser storage for flow testing. iOS uses native pickers and notification scheduling.
