import {
  View,
  Text,
  ScrollView,
  Pressable,
  Modal,
  KeyboardAvoidingView,
  Platform,
  TextInput,
} from "react-native";
import { useLocalSearchParams, useRouter, useFocusEffect } from "expo-router";
import { useState, useEffect, useCallback, useRef } from "react";
import { useSQLiteContext } from "expo-sqlite";
import { Ionicons } from "@expo/vector-icons";
import { useWorkoutStore, type ActiveExercise } from "../../stores/workoutStore";
import { SetRow } from "../../components/SetRow";
import { ExercisePickerModal } from "../../components/ExercisePickerModal";
import { MuscleGroupBadge } from "../../components/MuscleGroupBadge";
import {
  addExerciseToWorkout,
  finishWorkout,
  getLastPerformance,
  removeExerciseFromWorkout,
} from "../../db/workouts";
import { createSet, completeSet, deleteSet } from "../../db/sets";
import { colors } from "../../constants/theme";
import type { Exercise } from "../../types";

function useElapsedTime(startedAt: Date | null) {
  const [elapsed, setElapsed] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!startedAt) return;
    intervalRef.current = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startedAt.getTime()) / 1000));
    }, 1000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [startedAt]);

  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");
  return { elapsed, formatted: `${mm}:${ss}` };
}

function ExerciseBlock({
  item,
  onAddSet,
  onRemoveSet,
  onUpdateSet,
  onToggleSet,
  onRemoveExercise,
  previousPerformance,
}: {
  item: ActiveExercise;
  onAddSet: (workoutExerciseId: string) => void;
  onRemoveSet: (workoutExerciseId: string, setId: string) => void;
  onUpdateSet: (
    workoutExerciseId: string,
    setId: string,
    field: "weightKg" | "reps",
    value: string
  ) => void;
  onToggleSet: (workoutExerciseId: string, setId: string) => void;
  onRemoveExercise: (workoutExerciseId: string) => void;
  previousPerformance: { weight_kg: number | null; reps: number | null }[];
}) {
  return (
    <View className="mb-4 bg-surface rounded-2xl overflow-hidden">
      {/* Exercise Header */}
      <View className="flex-row items-center px-4 py-3 border-b border-border">
        <View className="flex-1">
          <Text className="text-text-primary text-base font-bold">
            {item.exercise.name}
          </Text>
          <View className="mt-1">
            <MuscleGroupBadge muscleGroup={item.exercise.muscle_group} />
          </View>
        </View>
        <Pressable
          onPress={() => onRemoveExercise(item.workoutExerciseId)}
          className="p-2"
        >
          <Ionicons name="ellipsis-horizontal" size={20} color={colors.textSecondary} />
        </Pressable>
      </View>

      {/* Column headers */}
      {(() => {
        const isCardio = item.exercise.exercise_type === "cardio";
        const isBodyweight = item.exercise.exercise_type === "bodyweight";
        return (
          <View className="flex-row items-center px-4 pt-2 pb-1 gap-3">
            <View className="w-7" />
            <View className="w-20">
              <Text className="text-text-secondary text-xs text-center">Previous</Text>
            </View>
            {!isBodyweight ? (
              <View className="flex-1">
                <Text className="text-text-secondary text-xs text-center">
                  {isCardio ? "min" : "kg"}
                </Text>
              </View>
            ) : (
              <View className="flex-1" />
            )}
            <View className="flex-1">
              <Text className="text-text-secondary text-xs text-center">
                {isCardio ? "km" : "reps"}
              </Text>
            </View>
            <View className="w-9" />
          </View>
        );
      })()}

      {/* Sets */}
      {item.sets.map((s, idx) => (
        <SetRow
          key={s.id}
          set={s}
          exerciseType={item.exercise.exercise_type}
          previousWeight={
            previousPerformance[idx]?.weight_kg?.toString() ?? null
          }
          previousReps={
            previousPerformance[idx]?.reps?.toString() ?? null
          }
          onWeightChange={(val) =>
            onUpdateSet(item.workoutExerciseId, s.id, "weightKg", val)
          }
          onRepsChange={(val) =>
            onUpdateSet(item.workoutExerciseId, s.id, "reps", val)
          }
          onToggleComplete={() => onToggleSet(item.workoutExerciseId, s.id)}
          onDelete={() => onRemoveSet(item.workoutExerciseId, s.id)}
        />
      ))}

      {/* Add Set */}
      <Pressable
        onPress={() => onAddSet(item.workoutExerciseId)}
        className="flex-row items-center justify-center gap-2 py-3 active:bg-surface-light"
      >
        <Ionicons name="add" size={16} color={colors.accent} />
        <Text className="text-accent text-sm font-semibold">Add Set</Text>
      </Pressable>
    </View>
  );
}

export default function ActiveWorkoutScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const db = useSQLiteContext();
  const {
    workoutId,
    startedAt,
    exercises,
    addExercise,
    removeExercise,
    addSet,
    removeSet,
    updateSet,
    toggleSetComplete,
    resetWorkout,
  } = useWorkoutStore();

  const { elapsed, formatted } = useElapsedTime(startedAt);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [workoutName, setWorkoutName] = useState("");
  const [notes, setNotes] = useState("");
  const [previousPerformances, setPreviousPerformances] = useState<
    Record<string, { weight_kg: number | null; reps: number | null }[]>
  >({});
  const [confirmModal, setConfirmModal] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    destructive?: boolean;
    onConfirm: () => void;
  } | null>(null);

  // Start workout if not already started
  useEffect(() => {
    if (id) useWorkoutStore.getState().startWorkout(id);
  }, [id]);

  // Reload previousPerformances whenever screen comes into focus
  // (handles re-entering after navigating away)
  useFocusEffect(
    useCallback(() => {
      const current = useWorkoutStore.getState().exercises;
      if (current.length === 0) return;
      (async () => {
        const updates: Record<string, { weight_kg: number | null; reps: number | null }[]> = {};
        for (const ex of current) {
          updates[ex.workoutExerciseId] = await getLastPerformance(db, ex.exercise.id);
        }
        setPreviousPerformances((p) => ({ ...updates, ...p }));
      })();
    }, [db])
  );

  const handleAddExercise = useCallback(
    async (exercise: Exercise) => {
      if (!workoutId) return;
      const weId = await addExerciseToWorkout(
        db,
        workoutId,
        exercise.id,
        exercises.length
      );

      // Load previous performance
      const prev = await getLastPerformance(db, exercise.id);
      setPreviousPerformances((p) => ({ ...p, [weId]: prev }));

      // Insert initial set(s) into DB immediately so IDs are valid
      const initialCount = prev.length > 0 ? prev.length : 1;
      const insertedSetIds: string[] = [];
      for (let i = 0; i < initialCount; i++) {
        const setId = await createSet(db, weId, i + 1);
        insertedSetIds.push(setId);
      }

      // Build prefill from previous performance
      const prefill = insertedSetIds.map((setId, i) => ({
        id: setId,
        weightKg: prev[i]?.weight_kg?.toString() ?? "",
        reps: prev[i]?.reps?.toString() ?? "",
      }));

      addExercise(weId, exercise, prefill);
    },
    [db, workoutId, exercises.length, addExercise]
  );

  const handleAddSet = useCallback(
    async (workoutExerciseId: string) => {
      const exerciseEntry = exercises.find(
        (e) => e.workoutExerciseId === workoutExerciseId
      );
      if (!exerciseEntry) return;
      const setId = await createSet(
        db,
        workoutExerciseId,
        exerciseEntry.sets.length + 1
      );
      addSet(workoutExerciseId, setId);
    },
    [db, exercises, addSet]
  );

  const handleRemoveSet = useCallback(
    async (workoutExerciseId: string, setId: string) => {
      await deleteSet(db, setId);
      removeSet(workoutExerciseId, setId);
      // Auto-remove exercise if no sets remain
      const updatedExercise = useWorkoutStore
        .getState()
        .exercises.find((e) => e.workoutExerciseId === workoutExerciseId);
      if (updatedExercise && updatedExercise.sets.length === 0) {
        await removeExerciseFromWorkout(db, workoutExerciseId);
        removeExercise(workoutExerciseId);
      }
    },
    [db, removeSet, removeExercise]
  );

  const handleToggleSet = useCallback(
    async (workoutExerciseId: string, setId: string) => {
      const exercise = exercises.find(
        (e) => e.workoutExerciseId === workoutExerciseId
      );
      const s = exercise?.sets.find((s) => s.id === setId);
      if (!s) return;

      const newCompleted = !s.isCompleted;
      if (newCompleted) {
        await completeSet(
          db,
          setId,
          s.weightKg ? parseFloat(s.weightKg) : null,
          s.reps ? parseInt(s.reps) : null
        );
      } else {
        await completeSet(db, setId, null, null);
      }
      toggleSetComplete(workoutExerciseId, setId);
    },
    [db, exercises, toggleSetComplete]
  );

  const handleRemoveExercise = useCallback(
    (workoutExerciseId: string) => {
      setConfirmModal({
        title: "Remove Exercise",
        message: "Remove this exercise and all its sets?",
        confirmLabel: "Remove",
        destructive: true,
        onConfirm: async () => {
          await removeExerciseFromWorkout(db, workoutExerciseId);
          removeExercise(workoutExerciseId);
        },
      });
    },
    [db, removeExercise]
  );

  const doFinish = useCallback(async () => {
    if (!workoutId) return;
    const muscleGroupList = [
      ...new Set(exercises.map((e) => e.exercise.muscle_group)),
    ];
    const autoName = muscleGroupList
      .slice(0, 2)
      .map((g) => g.charAt(0).toUpperCase() + g.slice(1))
      .join(" & ");
    const finalName = workoutName.trim() || autoName;
    await finishWorkout(db, workoutId, finalName, elapsed, notes.trim() || null);
    resetWorkout();
    router.replace(`/workout/summary/${workoutId}`);
  }, [db, workoutId, exercises, elapsed, workoutName, notes, resetWorkout, router]);

  const handleFinish = useCallback(() => {
    const allSets = exercises.flatMap((e) => e.sets);
    const completedSets = allSets.filter((s) => s.isCompleted);

    if (completedSets.length === 0) {
      setConfirmModal({
        title: "No sets completed",
        message: "Complete at least one set before finishing.",
        confirmLabel: "OK",
        onConfirm: () => {},
      });
      return;
    }

    const incompleteSets = allSets.length - completedSets.length;
    if (incompleteSets > 0) {
      setConfirmModal({
        title: "Incomplete sets",
        message: `${incompleteSets} set${incompleteSets !== 1 ? "s" : ""} not yet completed. Finish anyway?`,
        confirmLabel: "Finish",
        onConfirm: doFinish,
      });
      return;
    }

    doFinish();
  }, [exercises, doFinish]);

  const handleDiscard = useCallback(() => {
    setConfirmModal({
      title: "Discard Workout",
      message: "All progress will be lost. This cannot be undone.",
      confirmLabel: "Discard",
      destructive: true,
      onConfirm: async () => {
        if (workoutId) {
          const { deleteWorkout } = await import("../../db/workouts");
          await deleteWorkout(db, workoutId);
        }
        resetWorkout();
        router.back();
      },
    });
  }, [db, workoutId, resetWorkout, router]);

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-background"
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={0}
    >
      {/* Header */}
      <View className="px-4 pt-14 pb-3 border-b border-border">
        <View className="flex-row items-center">
          <Pressable onPress={() => router.back()} className="p-1 mr-2">
            <Ionicons name="chevron-down" size={24} color={colors.textSecondary} />
          </Pressable>
          <TextInput
            value={workoutName}
            onChangeText={setWorkoutName}
            placeholder="Workout name (optional)"
            placeholderTextColor={colors.textSecondary}
            className="flex-1 text-text-primary text-lg font-bold"
            returnKeyType="done"
          />
          <Pressable onPress={handleFinish} className="bg-success rounded-xl px-5 py-2 ml-2">
            <Text className="text-white font-bold">Finish</Text>
          </Pressable>
        </View>
        <Text className="text-accent text-sm font-mono ml-8 mt-0.5">{formatted}</Text>
      </View>

      {/* Content */}
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 16, paddingBottom: 120 }}
        keyboardShouldPersistTaps="handled"
      >
        {exercises.length === 0 && (
          <View className="items-center py-16">
            <Ionicons name="barbell-outline" size={48} color={colors.textSecondary} />
            <Text className="text-text-secondary text-base mt-4 text-center">
              Tap below to add your first exercise
            </Text>
          </View>
        )}

        {exercises.map((item) => (
          <ExerciseBlock
            key={item.workoutExerciseId}
            item={item}
            onAddSet={handleAddSet}
            onRemoveSet={handleRemoveSet}
            onUpdateSet={updateSet}
            onToggleSet={handleToggleSet}
            onRemoveExercise={handleRemoveExercise}
            previousPerformance={previousPerformances[item.workoutExerciseId] ?? []}
          />
        ))}

        {/* Notes */}
        <View className="bg-surface rounded-2xl px-4 py-3 mb-4">
          <TextInput
            value={notes}
            onChangeText={setNotes}
            placeholder="Add notes (optional)..."
            placeholderTextColor={colors.textSecondary}
            className="text-text-secondary text-sm"
            multiline
            numberOfLines={2}
          />
        </View>

        {/* Add Exercise Button */}
        <Pressable
          onPress={() => setPickerVisible(true)}
          className="flex-row items-center justify-center gap-2 border border-dashed border-border rounded-2xl py-4 active:bg-surface"
        >
          <Ionicons name="add-circle-outline" size={22} color={colors.accent} />
          <Text className="text-accent text-base font-semibold">
            Add Exercise
          </Text>
        </Pressable>

        {/* Discard */}
        <Pressable
          onPress={handleDiscard}
          className="items-center py-5 mt-2"
        >
          <Text className="text-destructive text-sm">Discard Workout</Text>
        </Pressable>
      </ScrollView>

      <ExercisePickerModal
        visible={pickerVisible}
        onClose={() => setPickerVisible(false)}
        onSelect={handleAddExercise}
      />

      {/* Confirm Modal */}
      <Modal
        visible={!!confirmModal}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmModal(null)}
      >
        <Pressable
          className="flex-1 bg-black/60 items-center justify-center px-8"
          onPress={() => setConfirmModal(null)}
        >
          <Pressable
            className="bg-surface rounded-2xl w-full overflow-hidden"
            onPress={(e) => e.stopPropagation()}
          >
            <View className="px-6 pt-6 pb-4">
              <Text className="text-text-primary text-lg font-bold mb-2">
                {confirmModal?.title}
              </Text>
              <Text className="text-text-secondary text-sm leading-5">
                {confirmModal?.message}
              </Text>
            </View>
            <View className="flex-row border-t border-border">
              <Pressable
                onPress={() => setConfirmModal(null)}
                className="flex-1 py-4 items-center active:bg-surface-light"
              >
                <Text className="text-text-secondary font-semibold">Cancel</Text>
              </Pressable>
              <View className="w-px bg-border" />
              <Pressable
                onPress={() => {
                  const cb = confirmModal?.onConfirm;
                  setConfirmModal(null);
                  cb?.();
                }}
                className="flex-1 py-4 items-center active:bg-surface-light"
              >
                <Text
                  style={confirmModal?.destructive ? { color: "#FF3B30" } : undefined}
                  className={`font-bold ${confirmModal?.destructive ? "" : "text-accent"}`}
                >
                  {confirmModal?.confirmLabel}
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </KeyboardAvoidingView>
  );
}
