import type { SQLiteDatabase } from "expo-sqlite";

export interface PR {
  exerciseId: string;
  exerciseName: string;
  type: "weight" | "reps";
  newValue: number;
  previousValue: number | null;
}

/**
 * For each completed set in the given workout, check if it beats the
 * all-time best weight or best reps for that exercise (excluding this workout).
 */
export async function detectPRs(
  db: SQLiteDatabase,
  workoutId: string
): Promise<PR[]> {
  // Get all completed sets from this workout with exercise info
  const currentSets = await db.getAllAsync<{
    exercise_id: string;
    exercise_name: string;
    weight_kg: number | null;
    reps: number | null;
  }>(
    `SELECT e.id as exercise_id, e.name as exercise_name,
            s.weight_kg, s.reps
     FROM sets s
     JOIN workout_exercises we ON we.id = s.workout_exercise_id
     JOIN exercises e ON e.id = we.exercise_id
     WHERE we.workout_id = ? AND s.is_completed = 1`,
    [workoutId]
  );

  if (currentSets.length === 0) return [];

  const prs: PR[] = [];
  const checkedExercises = new Set<string>();

  // Group by exercise
  const byExercise = new Map<string, typeof currentSets>();
  for (const s of currentSets) {
    if (!byExercise.has(s.exercise_id)) byExercise.set(s.exercise_id, []);
    byExercise.get(s.exercise_id)!.push(s);
  }

  for (const [exerciseId, sets] of byExercise) {
    const exerciseName = sets[0].exercise_name;

    // Best weight in this workout
    const bestWeight = Math.max(...sets.map((s) => s.weight_kg ?? 0));
    // Best reps in this workout
    const bestReps = Math.max(...sets.map((s) => s.reps ?? 0));

    // Previous all-time best weight (excluding this workout)
    const prevBestWeight = await db.getFirstAsync<{ best: number | null }>(
      `SELECT MAX(s.weight_kg) as best
       FROM sets s
       JOIN workout_exercises we ON we.id = s.workout_exercise_id
       WHERE we.exercise_id = ? AND we.workout_id != ? AND s.is_completed = 1`,
      [exerciseId, workoutId]
    );

    // Previous all-time best reps (excluding this workout)
    const prevBestReps = await db.getFirstAsync<{ best: number | null }>(
      `SELECT MAX(s.reps) as best
       FROM sets s
       JOIN workout_exercises we ON we.id = s.workout_exercise_id
       WHERE we.exercise_id = ? AND we.workout_id != ? AND s.is_completed = 1`,
      [exerciseId, workoutId]
    );

    const prevWeight = prevBestWeight?.best ?? null;
    const prevReps = prevBestReps?.best ?? null;

    // New weight PR: beat previous best, or first time ever
    if (bestWeight > 0 && (prevWeight === null || bestWeight > prevWeight)) {
      prs.push({
        exerciseId,
        exerciseName,
        type: "weight",
        newValue: bestWeight,
        previousValue: prevWeight,
      });
    }

    // New reps PR: beat previous best reps, or first time ever
    if (bestReps > 0 && (prevReps === null || bestReps > prevReps)) {
      prs.push({
        exerciseId,
        exerciseName,
        type: "reps",
        newValue: bestReps,
        previousValue: prevReps,
      });
    }
  }

  return prs;
}
