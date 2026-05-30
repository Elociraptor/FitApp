import type { SQLiteDatabase } from "expo-sqlite";
import { defaultExercises } from "../constants/exercises";
import { generateId } from "../utils/uuid";

export async function initializeDatabase(db: SQLiteDatabase) {
  // PRAGMAs must run separately, not in a batch execAsync
  await db.runAsync("PRAGMA journal_mode = WAL");
  await db.runAsync("PRAGMA foreign_keys = ON");

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS exercises (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      muscle_group TEXT NOT NULL,
      exercise_type TEXT NOT NULL DEFAULT 'weight_reps',
      is_custom INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS workouts (
      id TEXT PRIMARY KEY,
      name TEXT,
      started_at TEXT NOT NULL,
      finished_at TEXT,
      duration_s INTEGER,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS workout_exercises (
      id TEXT PRIMARY KEY,
      workout_id TEXT NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
      exercise_id TEXT NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
      sort_order INTEGER NOT NULL DEFAULT 0,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sets (
      id TEXT PRIMARY KEY,
      workout_exercise_id TEXT NOT NULL REFERENCES workout_exercises(id) ON DELETE CASCADE,
      set_number INTEGER NOT NULL,
      weight_kg REAL,
      reps INTEGER,
      is_completed INTEGER NOT NULL DEFAULT 0,
      rpe REAL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS weight_logs (
      id TEXT PRIMARY KEY,
      weight_kg REAL NOT NULL,
      logged_at TEXT NOT NULL DEFAULT (datetime('now')),
      notes TEXT
    );

    CREATE TABLE IF NOT EXISTS templates (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS template_exercises (
      id TEXT PRIMARY KEY,
      template_id TEXT NOT NULL REFERENCES templates(id) ON DELETE CASCADE,
      exercise_id TEXT NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
      sort_order INTEGER NOT NULL DEFAULT 0,
      default_sets INTEGER NOT NULL DEFAULT 3
    );

    CREATE INDEX IF NOT EXISTS idx_workouts_started ON workouts(started_at DESC);
    CREATE INDEX IF NOT EXISTS idx_workout_exercises_workout ON workout_exercises(workout_id);
    CREATE INDEX IF NOT EXISTS idx_sets_workout_exercise ON sets(workout_exercise_id);
    CREATE INDEX IF NOT EXISTS idx_weight_logs_date ON weight_logs(logged_at DESC);
  `);

  // Seed built-in exercises — INSERT OR IGNORE so new exercises are added
  // on app update without duplicating existing ones (name is the natural key)
  for (const exercise of defaultExercises) {
    await db.runAsync(
      `INSERT OR IGNORE INTO exercises (id, name, muscle_group, exercise_type, is_custom)
       SELECT ?, ?, ?, ?, 0 WHERE NOT EXISTS (SELECT 1 FROM exercises WHERE name = ? AND is_custom = 0)`,
      [generateId(), exercise.name, exercise.muscle_group, exercise.exercise_type, exercise.name]
    );
  }
}
