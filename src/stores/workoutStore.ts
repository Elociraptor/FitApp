import { create } from "zustand";
import type { Exercise } from "../types";
import { generateId } from "../utils/uuid";

export interface ActiveSet {
  id: string;       // matches DB row id
  setNumber: number;
  weightKg: string; // string for text input
  reps: string;     // string for text input
  isCompleted: boolean;
}

export interface ActiveExercise {
  workoutExerciseId: string;
  exercise: Exercise;
  sets: ActiveSet[];
  sortOrder: number;
}

interface WorkoutStore {
  workoutId: string | null;
  startedAt: Date | null;
  exercises: ActiveExercise[];

  startWorkout: (workoutId: string) => void;
  addExercise: (
    workoutExerciseId: string,
    exercise: Exercise,
    prefillSets?: { id: string; weightKg: string; reps: string }[]
  ) => void;
  removeExercise: (workoutExerciseId: string) => void;
  addSet: (workoutExerciseId: string, setId: string) => void;
  removeSet: (workoutExerciseId: string, setId: string) => void;
  updateSet: (
    workoutExerciseId: string,
    setId: string,
    field: "weightKg" | "reps",
    value: string
  ) => void;
  toggleSetComplete: (workoutExerciseId: string, setId: string) => void;
  resetWorkout: () => void;
}

export const useWorkoutStore = create<WorkoutStore>((set) => ({
  workoutId: null,
  startedAt: null,
  exercises: [],

  startWorkout: (workoutId) => {
    set((state) => {
      // Don't reset exercises if this workout is already active
      if (state.workoutId === workoutId) return {};
      return { workoutId, startedAt: new Date(), exercises: [] };
    });
  },

  addExercise: (workoutExerciseId, exercise, prefillSets = []) => {
    set((state) => {
      // prefillSets always come from DB (with real IDs) — use them directly
      const initialSets: ActiveSet[] = prefillSets.map((s, i) => ({
        id: s.id,
        setNumber: i + 1,
        weightKg: s.weightKg,
        reps: s.reps,
        isCompleted: false,
      }));

      return {
        exercises: [
          ...state.exercises,
          {
            workoutExerciseId,
            exercise,
            sets: initialSets,
            sortOrder: state.exercises.length,
          },
        ],
      };
    });
  },

  removeExercise: (workoutExerciseId) => {
    set((state) => ({
      exercises: state.exercises.filter(
        (e) => e.workoutExerciseId !== workoutExerciseId
      ),
    }));
  },

  addSet: (workoutExerciseId, setId) => {
    set((state) => ({
      exercises: state.exercises.map((e) => {
        if (e.workoutExerciseId !== workoutExerciseId) return e;
        const lastSet = e.sets[e.sets.length - 1];
        return {
          ...e,
          sets: [
            ...e.sets,
            {
              id: setId,
              setNumber: e.sets.length + 1,
              weightKg: lastSet?.weightKg ?? "",
              reps: lastSet?.reps ?? "",
              isCompleted: false,
            },
          ],
        };
      }),
    }));
  },

  removeSet: (workoutExerciseId, setId) => {
    set((state) => ({
      exercises: state.exercises.map((e) => {
        if (e.workoutExerciseId !== workoutExerciseId) return e;
        const filtered = e.sets.filter((s) => s.id !== setId);
        return {
          ...e,
          sets: filtered.map((s, i) => ({ ...s, setNumber: i + 1 })),
        };
      }),
    }));
  },

  updateSet: (workoutExerciseId, setId, field, value) => {
    set((state) => ({
      exercises: state.exercises.map((e) => {
        if (e.workoutExerciseId !== workoutExerciseId) return e;
        return {
          ...e,
          sets: e.sets.map((s) =>
            s.id === setId ? { ...s, [field]: value } : s
          ),
        };
      }),
    }));
  },

  toggleSetComplete: (workoutExerciseId, setId) => {
    set((state) => ({
      exercises: state.exercises.map((e) => {
        if (e.workoutExerciseId !== workoutExerciseId) return e;
        return {
          ...e,
          sets: e.sets.map((s) =>
            s.id === setId ? { ...s, isCompleted: !s.isCompleted } : s
          ),
        };
      }),
    }));
  },

  resetWorkout: () => {
    set({ workoutId: null, startedAt: null, exercises: [] });
  },
}));
