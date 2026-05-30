import type { SQLiteDatabase } from "expo-sqlite";
import type { Exercise, MuscleGroup } from "../types";
import { generateId } from "../utils/uuid";

export async function getAllExercises(db: SQLiteDatabase): Promise<Exercise[]> {
  return await db.getAllAsync<Exercise>(
    "SELECT * FROM exercises ORDER BY name ASC"
  );
}

export async function getExercisesByMuscleGroup(
  db: SQLiteDatabase,
  muscleGroup: MuscleGroup
): Promise<Exercise[]> {
  return await db.getAllAsync<Exercise>(
    "SELECT * FROM exercises WHERE muscle_group = ? ORDER BY name ASC",
    [muscleGroup]
  );
}

export async function searchExercises(
  db: SQLiteDatabase,
  query: string
): Promise<Exercise[]> {
  return await db.getAllAsync<Exercise>(
    "SELECT * FROM exercises WHERE name LIKE ? ORDER BY name ASC",
    [`%${query}%`]
  );
}

export async function getExerciseById(
  db: SQLiteDatabase,
  id: string
): Promise<Exercise | null> {
  return await db.getFirstAsync<Exercise>(
    "SELECT * FROM exercises WHERE id = ?",
    [id]
  );
}

export async function createCustomExercise(
  db: SQLiteDatabase,
  name: string,
  muscleGroup: MuscleGroup,
  exerciseType: string
): Promise<string> {
  const id = generateId();
  await db.runAsync(
    "INSERT INTO exercises (id, name, muscle_group, exercise_type, is_custom) VALUES (?, ?, ?, ?, 1)",
    [id, name, muscleGroup, exerciseType]
  );
  return id;
}
