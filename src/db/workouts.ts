import type { SQLiteDatabase } from "expo-sqlite";
import type { Workout, WorkoutExercise, Exercise, WorkoutSet } from "../types";
import { generateId } from "../utils/uuid";

export async function createWorkout(db: SQLiteDatabase): Promise<string> {
  const id = generateId();
  const now = new Date().toISOString();
  await db.runAsync(
    "INSERT INTO workouts (id, started_at) VALUES (?, ?)",
    [id, now]
  );
  return id;
}

export async function getWorkoutById(
  db: SQLiteDatabase,
  id: string
): Promise<Workout | null> {
  return await db.getFirstAsync<Workout>(
    "SELECT * FROM workouts WHERE id = ?",
    [id]
  );
}

export async function getAllWorkouts(db: SQLiteDatabase): Promise<Workout[]> {
  return await db.getAllAsync<Workout>(
    "SELECT * FROM workouts WHERE finished_at IS NOT NULL ORDER BY started_at DESC"
  );
}

export async function finishWorkout(
  db: SQLiteDatabase,
  id: string,
  name: string | null,
  durationSeconds: number,
  notes: string | null = null
): Promise<void> {
  const now = new Date().toISOString();
  await db.runAsync(
    "UPDATE workouts SET finished_at = ?, duration_s = ?, name = ?, notes = ? WHERE id = ?",
    [now, durationSeconds, name, notes, id]
  );
}

export async function deleteWorkout(
  db: SQLiteDatabase,
  id: string
): Promise<void> {
  await db.runAsync("DELETE FROM workouts WHERE id = ?", [id]);
}

export async function addExerciseToWorkout(
  db: SQLiteDatabase,
  workoutId: string,
  exerciseId: string,
  sortOrder: number
): Promise<string> {
  const id = generateId();
  await db.runAsync(
    "INSERT INTO workout_exercises (id, workout_id, exercise_id, sort_order) VALUES (?, ?, ?, ?)",
    [id, workoutId, exerciseId, sortOrder]
  );
  return id;
}

type FlatWorkoutExercise = WorkoutExercise & {
  exercise: Exercise;
  // These are flattened from the JOIN
  exercise_name: string;
  muscle_group: string;
  exercise_type: string;
  is_custom: number;
};

export async function getWorkoutExercises(
  db: SQLiteDatabase,
  workoutId: string
): Promise<FlatWorkoutExercise[]> {
  const rows = await db.getAllAsync<Omit<FlatWorkoutExercise, "exercise"> & {
    exercise_id: string;
    exercise_name: string;
    muscle_group: string;
    exercise_type: string;
    is_custom: number;
  }>(
    `SELECT we.*, e.name as exercise_name, e.muscle_group, e.exercise_type, e.is_custom
     FROM workout_exercises we
     JOIN exercises e ON e.id = we.exercise_id
     WHERE we.workout_id = ?
     ORDER BY we.sort_order ASC`,
    [workoutId]
  );

  return rows.map((row) => ({
    ...row,
    muscle_group: row.muscle_group,
    exercise: {
      id: row.exercise_id,
      name: row.exercise_name,
      muscle_group: row.muscle_group as Exercise["muscle_group"],
      exercise_type: row.exercise_type as Exercise["exercise_type"],
      is_custom: row.is_custom === 1,
      created_at: row.created_at,
    },
  }));
}

export async function removeExerciseFromWorkout(
  db: SQLiteDatabase,
  workoutExerciseId: string
): Promise<void> {
  await db.runAsync(
    "DELETE FROM workout_exercises WHERE id = ?",
    [workoutExerciseId]
  );
}

export async function getLastPerformance(
  db: SQLiteDatabase,
  exerciseId: string
): Promise<{ weight_kg: number | null; reps: number | null }[]> {
  // Find the most recent completed workout that contains this exercise
  const lastWorkoutExercise = await db.getFirstAsync<{ id: string }>(
    `SELECT we.id FROM workout_exercises we
     JOIN workouts w ON w.id = we.workout_id
     WHERE we.exercise_id = ? AND w.finished_at IS NOT NULL
     ORDER BY w.started_at DESC
     LIMIT 1`,
    [exerciseId]
  );

  if (!lastWorkoutExercise) return [];

  return await db.getAllAsync<{ weight_kg: number | null; reps: number | null }>(
    `SELECT weight_kg, reps FROM sets
     WHERE workout_exercise_id = ? AND is_completed = 1
     ORDER BY set_number ASC`,
    [lastWorkoutExercise.id]
  );
}
