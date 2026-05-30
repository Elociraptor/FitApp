import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import type { SQLiteDatabase } from "expo-sqlite";
import type { Template } from "../db/templates";
import { generateId } from "./uuid";

// ── Export ────────────────────────────────────────────────────────────────────

export async function exportAllWorkouts(db: SQLiteDatabase): Promise<void> {
  const workouts = await db.getAllAsync<Record<string, unknown>>(
    "SELECT * FROM workouts WHERE finished_at IS NOT NULL ORDER BY started_at DESC"
  );

  const result = [];
  for (const w of workouts) {
    const exercises = await db.getAllAsync<Record<string, unknown>>(
      `SELECT we.*, e.name as exercise_name, e.muscle_group, e.exercise_type
       FROM workout_exercises we
       JOIN exercises e ON e.id = we.exercise_id
       WHERE we.workout_id = ? ORDER BY we.sort_order`,
      [w.id as string]
    );

    const exercisesWithSets = [];
    for (const ex of exercises) {
      const sets = await db.getAllAsync<Record<string, unknown>>(
        "SELECT * FROM sets WHERE workout_exercise_id = ? AND is_completed = 1 ORDER BY set_number",
        [ex.id as string]
      );
      exercisesWithSets.push({ ...ex, sets });
    }

    result.push({ ...w, exercises: exercisesWithSets });
  }

  const json = JSON.stringify(
    { fitapp_export: true, version: 1, exported_at: new Date().toISOString(), workouts: result },
    null,
    2
  );
  const file = new File(Paths.cache, "fitapp_workouts.json");
  file.write(json);
  await Sharing.shareAsync(file.uri, {
    mimeType: "application/json",
    dialogTitle: "Export Workouts",
  });
}

export async function shareTemplate(
  db: SQLiteDatabase,
  template: Template
): Promise<void> {
  const exercises = await db.getAllAsync<Record<string, unknown>>(
    `SELECT te.*, e.name as exercise_name, e.muscle_group, e.exercise_type
     FROM template_exercises te
     JOIN exercises e ON e.id = te.exercise_id
     WHERE te.template_id = ? ORDER BY te.sort_order`,
    [template.id]
  );

  const payload = {
    fitapp_template: true,
    version: 1,
    name: template.name,
    exercises: exercises.map((e) => ({
      name: e.exercise_name,
      muscle_group: e.muscle_group,
      exercise_type: e.exercise_type,
      default_sets: e.default_sets,
    })),
  };

  const json = JSON.stringify(payload, null, 2);
  const safeName = template.name.replace(/[^a-z0-9]/gi, "_").toLowerCase();
  const file = new File(Paths.cache, `template_${safeName}.json`);
  file.write(json);
  await Sharing.shareAsync(file.uri, {
    mimeType: "application/json",
    dialogTitle: `Share "${template.name}"`,
  });
}

// ── Import ────────────────────────────────────────────────────────────────────

export type ImportWorkoutsResult = {
  imported: number;
  skipped: number;
};

export async function importWorkouts(
  db: SQLiteDatabase
): Promise<ImportWorkoutsResult | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ["application/json"] });
  if (picked.canceled) return null;

  const text = await picked.result.text();
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("Invalid JSON file.");
  }

  if (!data.fitapp_export || !Array.isArray(data.workouts)) {
    throw new Error("This file is not a FitApp workout export.");
  }

  let imported = 0;
  let skipped = 0;

  for (const w of data.workouts as Record<string, unknown>[]) {
    // Skip if workout ID already exists
    const exists = await db.getFirstAsync<{ id: string }>(
      "SELECT id FROM workouts WHERE id = ?",
      [w.id as string]
    );
    if (exists) { skipped++; continue; }

    await db.runAsync(
      "INSERT INTO workouts (id, name, started_at, finished_at, duration_s, notes) VALUES (?, ?, ?, ?, ?, ?)",
      [
        w.id as string,
        (w.name as string) ?? null,
        w.started_at as string,
        (w.finished_at as string) ?? null,
        (w.duration_s as number) ?? null,
        (w.notes as string) ?? null,
      ]
    );

    if (Array.isArray(w.exercises)) {
      for (const ex of w.exercises as Record<string, unknown>[]) {
        // Resolve exercise by name — find existing or create a stub
        let exerciseId = ex.exercise_id as string | undefined;
        if (!exerciseId) {
          const found = await db.getFirstAsync<{ id: string }>(
            "SELECT id FROM exercises WHERE name = ?",
            [ex.exercise_name as string]
          );
          exerciseId = found?.id ?? generateId();
          if (!found) {
            await db.runAsync(
              "INSERT OR IGNORE INTO exercises (id, name, muscle_group, exercise_type, is_custom) VALUES (?, ?, ?, ?, 0)",
              [
                exerciseId,
                ex.exercise_name as string,
                (ex.muscle_group as string) ?? "other",
                (ex.exercise_type as string) ?? "weight_reps",
              ]
            );
          }
        }

        const weId = ex.id as string ?? generateId();
        await db.runAsync(
          "INSERT OR IGNORE INTO workout_exercises (id, workout_id, exercise_id, sort_order) VALUES (?, ?, ?, ?)",
          [weId, w.id as string, exerciseId, (ex.sort_order as number) ?? 0]
        );

        if (Array.isArray(ex.sets)) {
          for (const s of ex.sets as Record<string, unknown>[]) {
            await db.runAsync(
              `INSERT OR IGNORE INTO sets
               (id, workout_exercise_id, set_number, weight_kg, reps, is_completed)
               VALUES (?, ?, ?, ?, ?, ?)`,
              [
                (s.id as string) ?? generateId(),
                weId,
                (s.set_number as number) ?? 1,
                (s.weight_kg as number) ?? null,
                (s.reps as number) ?? null,
                1,
              ]
            );
          }
        }
      }
    }

    imported++;
  }

  return { imported, skipped };
}

export async function importTemplate(
  db: SQLiteDatabase
): Promise<string | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ["application/json"] });
  if (picked.canceled) return null;

  const text = await picked.result.text();
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("Invalid JSON file.");
  }

  if (!data.fitapp_template || !Array.isArray(data.exercises)) {
    throw new Error("This file is not a FitApp template.");
  }

  const templateName = (data.name as string) ?? "Imported Template";
  const templateId = generateId();

  await db.runAsync(
    "INSERT INTO templates (id, name) VALUES (?, ?)",
    [templateId, templateName]
  );

  let order = 0;
  for (const ex of data.exercises as Record<string, unknown>[]) {
    const found = await db.getFirstAsync<{ id: string }>(
      "SELECT id FROM exercises WHERE name = ?",
      [ex.name as string]
    );

    let exerciseId: string;
    if (found) {
      exerciseId = found.id;
    } else {
      exerciseId = generateId();
      await db.runAsync(
        "INSERT INTO exercises (id, name, muscle_group, exercise_type, is_custom) VALUES (?, ?, ?, ?, 0)",
        [
          exerciseId,
          ex.name as string,
          (ex.muscle_group as string) ?? "other",
          (ex.exercise_type as string) ?? "weight_reps",
        ]
      );
    }

    await db.runAsync(
      "INSERT INTO template_exercises (id, template_id, exercise_id, sort_order, default_sets) VALUES (?, ?, ?, ?, ?)",
      [generateId(), templateId, exerciseId, order++, (ex.default_sets as number) ?? 3]
    );
  }

  return templateName;
}
