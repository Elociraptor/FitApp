import { View, Text, FlatList, Pressable, Alert } from "react-native";
import { useEffect, useState, useCallback } from "react";
import { useSQLiteContext } from "expo-sqlite";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { getAllWorkouts, getWorkoutExercises } from "../../db/workouts";
import { WorkoutHistoryCard } from "../../components/WorkoutHistoryCard";
import { exportAllWorkouts, importWorkouts } from "../../utils/export";
import { colors } from "../../constants/theme";
import type { Workout } from "../../types";

interface WorkoutSummary {
  workout: Workout;
  exerciseCount: number;
  muscleGroups: string[];
}

export default function HistoryScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const [workouts, setWorkouts] = useState<WorkoutSummary[]>([]);
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);

  const handleExport = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      await exportAllWorkouts(db);
    } catch {
      Alert.alert("Export failed", "Could not export workouts.");
    } finally {
      setExporting(false);
    }
  };

  const handleImport = async () => {
    if (importing) return;
    setImporting(true);
    try {
      const result = await importWorkouts(db);
      if (result) {
        Alert.alert(
          "Import complete",
          `${result.imported} workout${result.imported !== 1 ? "s" : ""} imported${result.skipped > 0 ? `, ${result.skipped} already existed` : ""}.`
        );
        loadWorkouts();
      }
    } catch (e: unknown) {
      Alert.alert("Import failed", e instanceof Error ? e.message : "Unknown error.");
    } finally {
      setImporting(false);
    }
  };

  const loadWorkouts = useCallback(async () => {
    const ws = await getAllWorkouts(db);
    const summaries: WorkoutSummary[] = [];
    for (const w of ws) {
      const exercises = await getWorkoutExercises(db, w.id);
      const muscleGroups = [...new Set(exercises.map((e) => e.muscle_group))];
      summaries.push({ workout: w, exerciseCount: exercises.length, muscleGroups });
    }
    setWorkouts(summaries);
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      loadWorkouts();
    }, [loadWorkouts])
  );

  return (
    <View className="flex-1 bg-background">
      {/* Header */}
      <View className="px-4 pt-14 pb-4 flex-row items-center gap-2">
        <Text className="text-text-primary text-2xl font-bold flex-1">History</Text>
        <Pressable
          onPress={handleImport}
          disabled={importing}
          className="flex-row items-center gap-1 bg-surface border border-border rounded-xl px-3 py-1.5"
        >
          <Ionicons name="cloud-upload-outline" size={15} color={colors.accent} />
          <Text className="text-accent text-sm font-semibold">Import</Text>
        </Pressable>
        <Pressable
          onPress={handleExport}
          disabled={exporting}
          className="flex-row items-center gap-1 bg-surface border border-border rounded-xl px-3 py-1.5"
        >
          <Ionicons name="download-outline" size={15} color={colors.accent} />
          <Text className="text-accent text-sm font-semibold">Export</Text>
        </Pressable>
      </View>

      <FlatList
        data={workouts}
        keyExtractor={(item) => item.workout.id}
        renderItem={({ item }) => (
          <WorkoutHistoryCard
            workout={item.workout}
            exerciseCount={item.exerciseCount}
            muscleGroups={item.muscleGroups}
            onPress={() => router.push(`/history/${item.workout.id}`)}
          />
        )}
        ListEmptyComponent={
          <View className="flex-1 items-center justify-center py-24">
            <Ionicons name="time-outline" size={52} color={colors.textSecondary} />
            <Text className="text-text-secondary text-lg mt-4 font-medium">
              No workouts yet
            </Text>
            <Text className="text-text-secondary text-sm mt-1">
              Start your first workout in the + tab
            </Text>
          </View>
        }
        contentContainerStyle={{ paddingBottom: 100 }}
      />
    </View>
  );
}
