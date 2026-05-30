export interface Exercise {
  id: string;
  name: string;
  muscle_group: MuscleGroup;
  exercise_type: ExerciseType;
  is_custom: boolean;
  created_at: string;
}

export interface Workout {
  id: string;
  name: string | null;
  started_at: string;
  finished_at: string | null;
  duration_s: number | null;
  notes: string | null;
  created_at: string;
}

export interface WorkoutExercise {
  id: string;
  workout_id: string;
  exercise_id: string;
  sort_order: number;
  notes: string | null;
  created_at: string;
}

export interface WorkoutSet {
  id: string;
  workout_exercise_id: string;
  set_number: number;
  weight_kg: number | null;
  reps: number | null;
  is_completed: boolean;
  rpe: number | null;
  created_at: string;
}

export type MuscleGroup =
  | "chest"
  | "back"
  | "shoulders"
  | "legs"
  | "arms"
  | "core"
  | "cardio"
  | "other";

export type ExerciseType = "weight_reps" | "bodyweight" | "cardio";

export interface WorkoutWithExercises extends Workout {
  exercises: (WorkoutExercise & {
    exercise: Exercise;
    sets: WorkoutSet[];
  })[];
}
