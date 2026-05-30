import type { SQLiteDatabase } from "expo-sqlite";
import type { WorkoutSet } from "../types";
import { generateId } from "../utils/uuid";

export async function createSet(
  db: SQLiteDatabase,
  workoutExerciseId: string,
  setNumber: number
): Promise<string> {
  const id = generateId();
  await db.runAsync(
    "INSERT INTO sets (id, workout_exercise_id, set_number) VALUES (?, ?, ?)",
    [id, workoutExerciseId, setNumber]
  );
  return id;
}

export async function updateSet(
  db: SQLiteDatabase,
  setId: string,
  weightKg: number | null,
  reps: number | null
): Promise<void> {
  await db.runAsync(
    "UPDATE sets SET weight_kg = ?, reps = ? WHERE id = ?",
    [weightKg, reps, setId]
  );
}

export async function completeSet(
  db: SQLiteDatabase,
  setId: string,
  weightKg: number | null,
  reps: number | null
): Promise<void> {
  await db.runAsync(
    "UPDATE sets SET is_completed = 1, weight_kg = ?, reps = ? WHERE id = ?",
    [weightKg, reps, setId]
  );
}

export async function uncompleteSet(
  db: SQLiteDatabase,
  setId: string
): Promise<void> {
  await db.runAsync(
    "UPDATE sets SET is_completed = 0 WHERE id = ?",
    [setId]
  );
}

export async function getSetsForWorkoutExercise(
  db: SQLiteDatabase,
  workoutExerciseId: string
): Promise<WorkoutSet[]> {
  return await db.getAllAsync<WorkoutSet>(
    "SELECT * FROM sets WHERE workout_exercise_id = ? ORDER BY set_number ASC",
    [workoutExerciseId]
  );
}

export async function deleteSet(
  db: SQLiteDatabase,
  setId: string
): Promise<void> {
  await db.runAsync("DELETE FROM sets WHERE id = ?", [setId]);
}
