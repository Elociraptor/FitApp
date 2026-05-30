import { View, Text, ScrollView, Pressable } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { useSQLiteContext } from "expo-sqlite";
import { Ionicons } from "@expo/vector-icons";
import { getWorkoutById, getWorkoutExercises } from "../../db/workouts";
import { getSetsForWorkoutExercise } from "../../db/sets";
import { MuscleGroupBadge } from "../../components/MuscleGroupBadge";
import { colors } from "../../constants/theme";
import type { Workout, WorkoutExercise, Exercise, WorkoutSet } from "../../types";

interface ExerciseDetail {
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

export default function WorkoutDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const db = useSQLiteContext();
  const [workout, setWorkout] = useState<Workout | null>(null);
  const [exercises, setExercises] = useState<ExerciseDetail[]>([]);

  useEffect(() => {
    async function load() {
      if (!id) return;
      const w = await getWorkoutById(db, id);
      setWorkout(w);
      const wes = await getWorkoutExercises(db, id);
      const details: ExerciseDetail[] = [];
      for (const we of wes) {
        const sets = await getSetsForWorkoutExercise(db, we.id);
        details.push({ workoutExercise: we, sets });
      }
      setExercises(details);
    }
    load();
  }, [id, db]);

  const totalVolume = exercises
    .flatMap((e) => e.sets.filter((s) => s.is_completed))
    .reduce((sum, s) => sum + (s.weight_kg ?? 0) * (s.reps ?? 0), 0);

  return (
    <View className="flex-1 bg-background">
      {/* Header */}
      <View className="flex-row items-center px-4 pt-14 pb-3 border-b border-border">
        <Pressable onPress={() => router.back()} className="p-1 mr-3">
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </Pressable>
        <View className="flex-1">
          <Text className="text-text-primary text-xl font-bold">
            {workout?.name ?? "Workout"}
          </Text>
          {workout?.started_at && (
            <Text className="text-text-secondary text-sm">
              {new Date(workout.started_at).toLocaleDateString("en-US", {
                weekday: "long",
                month: "long",
                day: "numeric",
              })}
            </Text>
          )}
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }}>
        {/* Notes */}
        {workout?.notes ? (
          <View className="bg-surface rounded-2xl px-4 py-3 mb-4 flex-row items-start gap-2">
            <Ionicons name="document-text-outline" size={16} color={colors.textSecondary} style={{ marginTop: 2 }} />
            <Text className="text-text-secondary text-sm flex-1">{workout.notes}</Text>
          </View>
        ) : null}

        {/* Stats row */}
        <View className="flex-row gap-3 mb-5">
          {workout?.duration_s != null && (
            <View className="flex-1 bg-surface rounded-2xl p-3 items-center">
              <Ionicons name="time-outline" size={20} color={colors.accent} />
              <Text className="text-text-primary font-bold mt-1">
                {formatDuration(workout.duration_s)}
              </Text>
              <Text className="text-text-secondary text-xs">Duration</Text>
            </View>
          )}
          <View className="flex-1 bg-surface rounded-2xl p-3 items-center">
            <Ionicons name="barbell-outline" size={20} color={colors.accent} />
            <Text className="text-text-primary font-bold mt-1">
              {exercises.length}
            </Text>
            <Text className="text-text-secondary text-xs">Exercises</Text>
          </View>
          {totalVolume > 0 && (
            <View className="flex-1 bg-surface rounded-2xl p-3 items-center">
              <Ionicons name="trending-up-outline" size={20} color={colors.accent} />
              <Text className="text-text-primary font-bold mt-1">
                {Math.round(totalVolume)}
              </Text>
              <Text className="text-text-secondary text-xs">Volume kg</Text>
            </View>
          )}
        </View>

        {/* Exercises */}
        {exercises.map(({ workoutExercise: we, sets }) => {
          const completedSets = sets.filter((s) => s.is_completed);
          return (
            <View key={we.id} className="bg-surface rounded-2xl p-4 mb-3">
              <View className="flex-row items-center gap-2 mb-3">
                <Text className="text-text-primary font-bold text-base flex-1">
                  {we.exercise.name}
                </Text>
                <MuscleGroupBadge muscleGroup={we.exercise.muscle_group} />
              </View>

              {/* Set headers */}
              <View className="flex-row mb-1">
                <Text className="text-text-secondary text-xs w-8">Set</Text>
                <Text className="text-text-secondary text-xs flex-1 text-center">Weight</Text>
                <Text className="text-text-secondary text-xs flex-1 text-center">Reps</Text>
              </View>

              {completedSets.map((s) => (
                <View key={s.id} className="flex-row py-1">
                  <Text className="text-text-secondary text-sm w-8">{s.set_number}</Text>
                  <Text className="text-text-primary text-sm flex-1 text-center font-medium">
                    {s.weight_kg ?? "BW"} kg
                  </Text>
                  <Text className="text-text-primary text-sm flex-1 text-center font-medium">
                    {s.reps}
                  </Text>
                </View>
              ))}

              {completedSets.length === 0 && (
                <Text className="text-text-secondary text-sm">No sets completed</Text>
              )}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}
