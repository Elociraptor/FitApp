import type { SQLiteDatabase } from "expo-sqlite";
import { generateId } from "../utils/uuid";
import type { Exercise } from "../types";

export interface Template {
  id: string;
  name: string;
  created_at: string;
}

export interface TemplateExercise {
  id: string;
  template_id: string;
  exercise_id: string;
  sort_order: number;
  default_sets: number;
  // joined fields
  exercise_name: string;
  muscle_group: string;
  exercise_type: string;
}

export async function getAllTemplates(db: SQLiteDatabase): Promise<Template[]> {
  return await db.getAllAsync<Template>(
    "SELECT * FROM templates ORDER BY created_at DESC"
  );
}

export async function getTemplateWithExercises(
  db: SQLiteDatabase,
  templateId: string
): Promise<{ template: Template; exercises: TemplateExercise[] } | null> {
  const template = await db.getFirstAsync<Template>(
    "SELECT * FROM templates WHERE id = ?",
    [templateId]
  );
  if (!template) return null;

  const exercises = await db.getAllAsync<TemplateExercise>(
    `SELECT te.*, e.name as exercise_name, e.muscle_group, e.exercise_type
     FROM template_exercises te
     JOIN exercises e ON e.id = te.exercise_id
     WHERE te.template_id = ?
     ORDER BY te.sort_order ASC`,
    [templateId]
  );

  return { template, exercises };
}

export async function createTemplate(
  db: SQLiteDatabase,
  name: string,
  exerciseIds: { id: string; defaultSets: number }[]
): Promise<string> {
  const templateId = generateId();
  await db.runAsync(
    "INSERT INTO templates (id, name) VALUES (?, ?)",
    [templateId, name]
  );

  for (let i = 0; i < exerciseIds.length; i++) {
    await db.runAsync(
      "INSERT INTO template_exercises (id, template_id, exercise_id, sort_order, default_sets) VALUES (?, ?, ?, ?, ?)",
      [generateId(), templateId, exerciseIds[i].id, i, exerciseIds[i].defaultSets]
    );
  }

  return templateId;
}

export async function createTemplateFromWorkout(
  db: SQLiteDatabase,
  name: string,
  workoutId: string
): Promise<string> {
  const exercises = await db.getAllAsync<{ exercise_id: string; set_count: number }>(
    `SELECT we.exercise_id, COUNT(s.id) as set_count
     FROM workout_exercises we
     LEFT JOIN sets s ON s.workout_exercise_id = we.id AND s.is_completed = 1
     WHERE we.workout_id = ?
     GROUP BY we.exercise_id
     ORDER BY we.sort_order ASC`,
    [workoutId]
  );

  return await createTemplate(
    db,
    name,
    exercises.map((e) => ({ id: e.exercise_id, defaultSets: Math.max(e.set_count, 1) }))
  );
}

export async function deleteTemplate(
  db: SQLiteDatabase,
  templateId: string
): Promise<void> {
  await db.runAsync("DELETE FROM templates WHERE id = ?", [templateId]);
}
