# FitApp — CLAUDE.md

Alles Wichtige für Claude Code in diesem Projekt.

---

## Stack & Versionen

| Tech | Version | Hinweis |
|---|---|---|
| Expo SDK | 56 | Docs: https://docs.expo.dev/versions/v56.0.0/ |
| React Native | 0.85.3 | |
| TypeScript | strict | `npx tsc --noEmit` vor jedem Commit |
| NativeWind | v4 | Tailwind für RN — kein `style={}` wenn eine Klasse reicht |
| Expo Router | file-based | Stack + Tabs, kein manuelles Navigator-Setup |
| expo-sqlite | lokal | Kein Backend, kein ORM, raw SQL |
| Zustand | aktives Workout | Nur ephemerer State — Persistenz läuft über SQLite |
| expo-crypto | UUID | `generateId()` aus `src/utils/uuid.ts` — nie `crypto.randomUUID()` direkt |
| expo-file-system | v2 (neu) | `File` + `Paths` Klassen — **nicht** die alte `FileSystem.*` API |

---

## Kritische Eigenheiten

### expo-file-system (SDK 56)
Die alte API (`FileSystem.cacheDirectory`, `writeAsStringAsync`) ist deprecated und wirft zur Laufzeit.
Immer die neue API verwenden:
```ts
import { File, Paths } from "expo-file-system";
const file = new File(Paths.cache, "filename.json");
file.write(content);           // sync
const text = await file.text(); // async
```

### SQLite — PRAGMAs einzeln ausführen
```ts
// ✅ richtig
await db.runAsync("PRAGMA journal_mode = WAL");
await db.runAsync("PRAGMA foreign_keys = ON");

// ❌ falsch — wirft FK-Constraint-Fehler zur Laufzeit
await db.execAsync("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
```

### SQLite — is_custom ist ein Integer
SQLite gibt `is_custom` als `0` oder `1` zurück, nicht als boolean.
```ts
// ✅
showCustomBadge={!!item.is_custom}
// ❌ — rendert "0" als Text-Node → RN crash
showCustomBadge={item.is_custom}
```

### Initial Sets sofort in DB einfügen
Sets müssen in der DB existieren **bevor** sie dem Zustand Store hinzugefügt werden, sonst FK-Constraint-Fehler.
Reihenfolge in `handleAddExercise`: DB insert → Store update.

### GestureHandlerRootView
Muss die gesamte App umschließen (in `_layout.tsx`), sonst funktioniert `Swipeable` nicht.

### UUID
```ts
import { generateId } from "../utils/uuid";
// Intern: ExpoCrypto.randomUUID()
```

---

## Farben & Theme

```ts
// src/constants/theme.ts
background:    "#0D0D0D"
surface:       "#1A1A1A"
border:        "#333333"
textPrimary:   "#FFFFFF"
textSecondary: "#999999"
accent:        "#2D6A4F"   // Dunkelgrün — nicht mehr Blau!
success:       "#34C759"
destructive:   "#FF3B30"
```

Farbe nie hardcoden — immer `colors.*` aus `theme.ts` oder Tailwind-Klassen.

---

## Projektstruktur

```
src/
├── app/
│   ├── _layout.tsx                  # Root: GestureHandlerRootView + SQLiteProvider
│   ├── (tabs)/
│   │   ├── _layout.tsx              # Custom TabBar mit aktivem Workout Banner
│   │   ├── index.tsx                # History (Export/Import)
│   │   ├── workout.tsx              # Templates + Workout starten
│   │   ├── exercises.tsx            # Übungsbibliothek + 1RM Rechner
│   │   └── weight.tsx               # Körpergewicht-Tracker
│   ├── workout/
│   │   ├── [id].tsx                 # Aktives Workout (Zustand + SQLite)
│   │   └── summary/[id].tsx         # Post-Workout Summary + PR-Erkennung
│   └── history/[id].tsx             # Workout-Detail (read-only)
├── components/
│   ├── SetRow.tsx                   # Swipeable, Haptics, cardio/bodyweight/weight_reps
│   ├── ExerciseCard.tsx             # ExerciseListItem — showCustomBadge={!!item.is_custom}
│   ├── ExercisePickerModal.tsx      # Bottom Sheet zum Hinzufügen
│   ├── MuscleGroupBadge.tsx         # alignSelf: flex-start wichtig!
│   ├── WorkoutHistoryCard.tsx
│   └── OneRMCalculator.tsx          # Epley + Brzycki + Lombardi Durchschnitt
├── db/
│   ├── schema.ts                    # CREATE TABLE + Seed (INSERT WHERE NOT EXISTS)
│   ├── exercises.ts
│   ├── workouts.ts                  # finishWorkout(db, id, name, duration, notes)
│   ├── sets.ts
│   ├── templates.ts
│   ├── weightLogs.ts
│   └── prs.ts                       # detectPRs(db, workoutId)
├── stores/
│   └── workoutStore.ts              # Zustand — nur aktives Workout
├── utils/
│   ├── uuid.ts                      # generateId() via expo-crypto
│   └── export.ts                    # exportAllWorkouts, shareTemplate, importWorkouts, importTemplate
├── constants/
│   ├── exercises.ts                 # ~130 vordefinierte Übungen
│   ├── muscleGroups.ts
│   └── theme.ts
└── types/index.ts
```

---

## Datenbankschema

```sql
exercises          id, name, muscle_group, exercise_type, is_custom, created_at
workouts           id, name, started_at, finished_at, duration_s, notes, created_at
workout_exercises  id, workout_id, exercise_id, sort_order, notes, created_at
sets               id, workout_exercise_id, set_number, weight_kg, reps, is_completed, rpe, created_at
weight_logs        id, weight_kg, logged_at, notes
templates          id, name, created_at
template_exercises id, template_id, exercise_id, sort_order, default_sets
```

`muscle_group` Werte: `chest | back | shoulders | legs | arms | core | cardio`
`exercise_type` Werte: `weight_reps | bodyweight | cardio`

---

## Exercise Types — UI-Verhalten

| type | Gewicht-Input | Reps-Input | Header |
|---|---|---|---|
| `weight_reps` | kg | reps | kg / reps |
| `bodyweight` | keiner (BW) | reps | — / reps |
| `cardio` | min | km | min / km |

---

## Seed-Logik

Übungen werden bei jedem App-Start über `INSERT WHERE NOT EXISTS` eingefügt — **nicht** nur wenn die Tabelle leer ist. Neue Übungen kommen so automatisch bei bestehenden Usern an.

---

## Build

### Android
Voraussetzung: Android Studio installiert, NDK vorhanden.
Java muss auf 17 oder 21 gesetzt sein — **nicht** Java 24 (inkompatibel mit react-native-worklets).

```bash
# JAVA_HOME dauerhaft in ~/.zshrc setzen:
export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"

npx expo run:android --device
```

`android/local.properties` enthält:
```
sdk.dir=/Users/eloschmelo/Library/Android/sdk
```

### iOS
```bash
npx expo run:ios          # Simulator
npx expo run:ios --device # Echtes Gerät per USB
```

### TypeScript prüfen
```bash
npx tsc --noEmit
```

### Bundle prüfen
```bash
npx expo export --platform ios
```

---

## Bekannte Fallen

- **`Alert.alert` nicht verwenden** — sieht auf Android schlecht aus. Stattdessen das custom `confirmModal` State-Pattern aus `workout/[id].tsx` nutzen.
- **`Diamond Push-Up` doppelt** — ist in `chest` und `arms` definiert. Der Seed überspringt Duplikate per Name, aber beim Anlegen neuer Übungen darauf achten.
- **Expo Go funktioniert nicht** — das Projekt nutzt native Module (`expo-sqlite`, `expo-crypto`, `react-native-gesture-handler`). Immer Development Build oder `expo run:*` verwenden.
- **`react-native-worklets`** braucht NDK. Falls CMake-Fehler auftreten: NDK in Android Studio nachinstallieren (SDK Manager → NDK).

---

## Android Crash: `rns_no_animation_20` (react-native-screens Bug)

**Symptom:** App startet und stürzt sofort ab mit:
```
java.lang.NoSuchFieldError: No field rns_no_animation_20 of type I in class Lcom/swmansion/rnscreens/R$anim
```

**Ursache:** Bug in `react-native-screens` 4.x — Animationsressourcen fehlen im Source-Tree des Packages, werden aber im Kotlin-Code referenziert. Tritt nach jedem `prebuild --clean` auf.

**Fix (einmalig nach jedem Clean-Prebuild):**
```bash
cp node_modules/react-native-screens/android/build/intermediates/packaged_res/debug/packageDebugResources/anim/*.xml android/app/src/main/res/anim/
```

**Vollständiger Ablauf nach `prebuild --clean`:**
```bash
# 1. Prebuild
JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home" npx expo prebuild --platform android --clean

# 2. SDK-Pfad wiederherstellen
echo "sdk.dir=/Users/eloschmelo/Library/Android/sdk" > android/local.properties

# 3. Fehlende Animationsressourcen kopieren
mkdir -p android/app/src/main/res/anim
cp node_modules/react-native-screens/android/build/intermediates/packaged_res/debug/packageDebugResources/anim/*.xml android/app/src/main/res/anim/

# 4. Alten CMake-Cache löschen
rm -rf android/app/build android/app/.cxx

# 5. Bauen
npx expo run:android
```
