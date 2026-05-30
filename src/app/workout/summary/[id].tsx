import { View, Text, ScrollView, Pressable, Alert, TextInput, Modal } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { useSQLiteContext } from "expo-sqlite";
import { Ionicons } from "@expo/vector-icons";
import { getWorkoutById, getWorkoutExercises } from "../../../db/workouts";
import { getSetsForWorkoutExercise } from "../../../db/sets";
import { createTemplateFromWorkout } from "../../../db/templates";
import { detectPRs, type PR } from "../../../db/prs";
import { MuscleGroupBadge } from "../../../components/MuscleGroupBadge";
import { colors } from "../../../constants/theme";
import type { Workout, WorkoutExercise, Exercise, WorkoutSet } from "../../../types";

interface ExerciseSummary {
  workoutExercise: WorkoutExercise & { exercise: Exercise };
  sets: WorkoutSet[];
}

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

function PRBanner({ prs }: { prs: PR[] }) {
  if (prs.length === 0) return null;
  return (
    <View className="bg-warning/10 border border-warning/40 rounded-2xl p-4 mb-4">
      <View className="flex-row items-center gap-2 mb-3">
        <Text className="text-lg">🏆</Text>
        <Text className="text-warning font-bold text-base">
          {prs.length} new Personal Record{prs.length !== 1 ? "s" : ""}!
        </Text>
      </View>
      {prs.map((pr, i) => (
        <View key={i} className="flex-row items-center gap-2 mb-1">
          <View className="w-1.5 h-1.5 rounded-full bg-warning" />
          <Text className="text-text-primary text-sm flex-1">
            <Text className="font-semibold">{pr.exerciseName}</Text>
            {pr.type === "weight"
              ? ` — ${pr.newValue} kg${pr.previousValue ? ` (was ${pr.previousValue} kg)` : " (first time!)"}`
              : ` — ${pr.newValue} reps${pr.previousValue ? ` (was ${pr.previousValue})` : " (first time!)"}`}
          </Text>
        </View>
      ))}
    </View>
  );
}

export default function WorkoutSummaryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const db = useSQLiteContext();
  const [workout, setWorkout] = useState<Workout | null>(null);
  const [exercises, setExercises] = useState<ExerciseSummary[]>([]);
  const [prs, setPrs] = useState<PR[]>([]);
  const [saveTemplateModal, setSaveTemplateModal] = useState(false);
  const [templateName, setTemplateName] = useState("");

  useEffect(() => {
    async function load() {
      if (!id) return;
      const w = await getWorkoutById(db, id);
      setWorkout(w);

      const wes = await getWorkoutExercises(db, id);
      const summaries: ExerciseSummary[] = [];
      for (const we of wes) {
        const sets = await getSetsForWorkoutExercise(db, we.id);
        summaries.push({ workoutExercise: we, sets });
      }
      setExercises(summaries);

      // Detect PRs
      const detectedPRs = await detectPRs(db, id);
      setPrs(detectedPRs);
    }
    load();
  }, [id, db]);

  const completedSets = exercises.flatMap((e) => e.sets.filter((s) => s.is_completed));
  const totalVolume = completedSets.reduce(
    (sum, s) => sum + (s.weight_kg ?? 0) * (s.reps ?? 0),
    0
  );

  // Build a set of exerciseIds that have PRs for badge display
  const prExerciseIds = new Set(prs.map((p) => p.exerciseId));

  return (
    <View className="flex-1 bg-background">
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 180 }}>
        {/* Header */}
        <View className="items-center py-6">
          <View className="w-16 h-16 bg-success/20 rounded-full items-center justify-center mb-4">
            <Ionicons name="checkmark-circle" size={40} color={colors.success} />
          </View>
          <Text className="text-text-primary text-2xl font-bold">
            {workout?.name ?? "Workout Complete!"}
          </Text>
          <Text className="text-text-secondary text-sm mt-1">
            {workout?.started_at
              ? new Date(workout.started_at).toLocaleDateString("en-US", {
                  weekday: "long",
                  month: "short",
                  day: "numeric",
                })
              : ""}
          </Text>
        </View>

        {/* PR Banner */}
        <PRBanner prs={prs} />

        {/* Stats */}
        <View className="flex-row gap-3 mb-6">
          <View className="flex-1 bg-surface rounded-2xl p-4 items-center">
            <Ionicons name="time-outline" size={22} color={colors.accent} />
            <Text className="text-text-primary font-bold text-lg mt-1">
              {workout?.duration_s ? formatDuration(workout.duration_s) : "—"}
            </Text>
            <Text className="text-text-secondary text-xs">Duration</Text>
          </View>
          <View className="flex-1 bg-surface rounded-2xl p-4 items-center">
            <Ionicons name="barbell-outline" size={22} color={colors.accent} />
            <Text className="text-text-primary font-bold text-lg mt-1">
              {exercises.length}
            </Text>
            <Text className="text-text-secondary text-xs">Exercises</Text>
          </View>
          <View className="flex-1 bg-surface rounded-2xl p-4 items-center">
            <Ionicons name="trending-up-outline" size={22} color={colors.accent} />
            <Text className="text-text-primary font-bold text-lg mt-1">
              {totalVolume > 0 ? `${Math.round(totalVolume)}` : "—"}
            </Text>
            <Text className="text-text-secondary text-xs">Volume kg</Text>
          </View>
        </View>

        {/* Exercise Breakdown */}
        {exercises.map(({ workoutExercise: we, sets }) => {
          const completed = sets.filter((s) => s.is_completed);
          if (completed.length === 0) return null;
          const hasPR = prExerciseIds.has(we.exercise.id);
          return (
            <View key={we.id} className={`rounded-2xl p-4 mb-3 ${hasPR ? "bg-warning/10 border border-warning/30" : "bg-surface"}`}>
              <View className="flex-row items-center gap-2 mb-2">
                <Text className="text-text-primary font-bold flex-1">
                  {we.exercise.name}
                </Text>
                {hasPR && <Text className="text-base">🏆</Text>}
                <MuscleGroupBadge muscleGroup={we.exercise.muscle_group} />
              </View>
              {completed.map((s) => (
                <Text key={s.id} className="text-text-secondary text-sm">
                  Set {s.set_number}: {s.weight_kg != null ? `${s.weight_kg} kg` : "BW"} × {s.reps} reps
                </Text>
              ))}
            </View>
          );
        })}
      </ScrollView>

      {/* Buttons */}
      <View className="absolute bottom-0 left-0 right-0 px-6 pb-10 pt-4 bg-background border-t border-border gap-3">
        <Pressable
          onPress={() => {
            setTemplateName(workout?.name ?? "");
            setSaveTemplateModal(true);
          }}
          className="border border-border rounded-2xl py-3 items-center flex-row justify-center gap-2"
        >
          <Ionicons name="layers-outline" size={18} color={colors.accent} />
          <Text className="text-accent font-semibold">Save as Template</Text>
        </Pressable>
        <Pressable
          onPress={() => router.replace("/")}
          className="bg-accent rounded-2xl py-4 items-center active:opacity-80"
        >
          <Text className="text-white text-lg font-bold">Done</Text>
        </Pressable>
      </View>

      {/* Save template modal */}
      <Modal visible={saveTemplateModal} transparent animationType="fade">
        <View className="flex-1 bg-black/60 items-center justify-center px-6">
          <View className="bg-surface rounded-2xl p-5 w-full">
            <Text className="text-text-primary font-bold text-lg mb-3">Save as Template</Text>
            <TextInput
              value={templateName}
              onChangeText={setTemplateName}
              placeholder="Template name"
              placeholderTextColor={colors.textSecondary}
              className="bg-background border border-border rounded-xl px-4 py-3 text-text-primary mb-4"
              autoFocus
            />
            <View className="flex-row gap-3">
              <Pressable
                onPress={() => setSaveTemplateModal(false)}
                className="flex-1 border border-border rounded-xl py-3 items-center"
              >
                <Text className="text-text-secondary font-semibold">Cancel</Text>
              </Pressable>
              <Pressable
                onPress={async () => {
                  if (!templateName.trim() || !id) return;
                  await createTemplateFromWorkout(db, templateName.trim(), id);
                  setSaveTemplateModal(false);
                  Alert.alert("Saved!", `Template "${templateName}" created.`);
                }}
                disabled={!templateName.trim()}
                className={`flex-1 bg-accent rounded-xl py-3 items-center ${!templateName.trim() ? "opacity-40" : ""}`}
              >
                <Text className="text-white font-bold">Save</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
