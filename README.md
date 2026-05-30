# FitApp

A cross-platform workout tracking app — a clone of [Strong](https://www.strong.app/), built with Expo and React Native. All data stays on-device, no account or backend required.

## Features

- Log workouts with exercises, sets, weight & reps
- Support for weight, bodyweight and cardio exercise types
- Previous performance shown as ghost text while logging
- PR detection (new best weight / new best reps) at end of workout
- Workout templates — create, start from template, share & import
- Exercise library with 130+ built-in exercises + custom exercise creation
- Muscle group filter and search
- Workout history with detail view
- Bodyweight tracker with chart
- 1RM calculator (Epley / Brzycki / Lombardi average)
- Workout notes and custom workout name
- Export all workouts as JSON / import from JSON
- Dark theme

---

## Tech Stack

| Area | Technology |
|---|---|
| Framework | [Expo](https://expo.dev/) SDK 56 + React Native 0.85 |
| Language | TypeScript |
| Routing | [Expo Router](https://expo.github.io/router/) (file-based) |
| Database | [expo-sqlite](https://docs.expo.dev/versions/v56.0.0/sdk/sqlite/) — local SQLite, no backend |
| Styling | [NativeWind](https://www.nativewind.dev/) v4 (Tailwind CSS for React Native) |
| State | [Zustand](https://zustand-demo.pmnd.rs/) — active workout in-memory state |
| Icons | [@expo/vector-icons](https://docs.expo.dev/guides/icons/) (Ionicons) |
| Gestures | [react-native-gesture-handler](https://docs.swmansion.com/react-native-gesture-handler/) — swipe-to-delete |
| Haptics | [expo-haptics](https://docs.expo.dev/versions/v56.0.0/sdk/haptics/) |
| File I/O | [expo-file-system](https://docs.expo.dev/versions/v56.0.0/sdk/filesystem/) |
| Sharing | [expo-sharing](https://docs.expo.dev/versions/v56.0.0/sdk/sharing/) |
| Crypto | [expo-crypto](https://docs.expo.dev/versions/v56.0.0/sdk/crypto/) — UUID generation |

---

## Project Structure

```
src/
├── app/                        # Expo Router screens
│   ├── _layout.tsx             # Root layout (SQLiteProvider, GestureHandler)
│   ├── (tabs)/
│   │   ├── index.tsx           # History tab
│   │   ├── workout.tsx         # Start workout / templates tab
│   │   ├── exercises.tsx       # Exercise library tab
│   │   └── weight.tsx          # Bodyweight tracker tab
│   ├── workout/
│   │   ├── [id].tsx            # Active workout screen
│   │   └── summary/[id].tsx    # Post-workout summary + PR detection
│   └── history/
│       └── [id].tsx            # Workout detail (read-only)
├── components/                 # Reusable UI components
│   ├── SetRow.tsx
│   ├── ExerciseCard.tsx
│   ├── ExercisePickerModal.tsx
│   ├── WorkoutHistoryCard.tsx
│   ├── MuscleGroupBadge.tsx
│   └── OneRMCalculator.tsx
├── db/                         # SQLite query modules
│   ├── schema.ts               # CREATE TABLE + seeding
│   ├── exercises.ts
│   ├── workouts.ts
│   ├── sets.ts
│   ├── templates.ts
│   ├── weightLogs.ts
│   └── prs.ts
├── stores/
│   └── workoutStore.ts         # Zustand store for active workout
├── constants/
│   ├── exercises.ts            # 130+ built-in exercise definitions
│   ├── muscleGroups.ts
│   └── theme.ts
├── utils/
│   ├── uuid.ts                 # expo-crypto UUID wrapper
│   └── export.ts               # Import / export logic
└── types/
    └── index.ts                # Shared TypeScript types
```

---

## Database Schema

Four core tables (SQLite, local only):

```sql
exercises         — id, name, muscle_group, exercise_type, is_custom
workouts          — id, name, started_at, finished_at, duration_s, notes
workout_exercises — id, workout_id, exercise_id, sort_order
sets              — id, workout_exercise_id, set_number, weight_kg, reps, is_completed, rpe
weight_logs       — id, weight_kg, logged_at, notes
templates         — id, name
template_exercises— id, template_id, exercise_id, sort_order, default_sets
```

---

## Installation

### Prerequisites

- [Node.js](https://nodejs.org/) 18+
- [Expo CLI](https://docs.expo.dev/more/expo-cli/): `npm install -g expo`

```bash
git clone <repo-url>
cd FitApp
npm install
```

### Run on iOS Simulator (Mac only, requires Xcode)

```bash
npx expo run:ios
```

### Run on a physical iPhone (USB)

```bash
npx expo run:ios --device
```

### Run on Android (requires Android Studio + SDK)

1. Install [Android Studio](https://developer.android.com/studio)
2. Open Android Studio → SDK Manager → install Android SDK
3. Connect your Android device via USB and enable **USB Debugging**
   (`Settings → About Phone → tap Build Number 7× → Developer Options → USB Debugging`)

```bash
npx expo run:android --device
```

### Build an APK without Android Studio (EAS Cloud)

```bash
npm install -g eas-cli
eas login          # free Expo account required
eas build:configure
eas build --platform android --profile preview
```

After ~10 minutes you receive a download link for the `.apk`. Transfer it to your device and install it (allow "Install from unknown sources" in Android settings).

---

## Export / Import

- **Export workouts:** History tab → Export button → shares a `fitapp_workouts.json`
- **Import workouts:** History tab → Import button → pick a `fitapp_workouts.json`
- **Share template:** Workout tab → share icon on any template → shares a `fitapp_template.json`
- **Import template:** Workout tab → Import button → pick a `fitapp_template.json`

Duplicate workouts (same ID) are skipped on import. Exercises not found by name are created automatically.
