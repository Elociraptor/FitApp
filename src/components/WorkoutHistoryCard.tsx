import { View, Text, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../constants/theme";
import type { Workout } from "../types";

interface Props {
  workout: Workout;
  exerciseCount: number;
  muscleGroups: string[];
  onPress: () => void;
}

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

export function WorkoutHistoryCard({
  workout,
  exerciseCount,
  muscleGroups,
  onPress,
}: Props) {
  const date = new Date(workout.started_at);
  const dateStr = date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
  const timeStr = date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });

  return (
    <Pressable
      onPress={onPress}
      className="bg-surface rounded-2xl p-4 mx-4 mb-3 active:opacity-80"
    >
      <View className="flex-row items-start">
        <View className="flex-1">
          <Text className="text-text-primary font-bold text-base">
            {workout.name ?? "Workout"}
          </Text>
          <Text className="text-text-secondary text-sm mt-0.5">
            {dateStr} · {timeStr}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
      </View>

      <View className="flex-row items-center gap-4 mt-3">
        {workout.duration_s != null && (
          <View className="flex-row items-center gap-1">
            <Ionicons name="time-outline" size={14} color={colors.textSecondary} />
            <Text className="text-text-secondary text-xs">
              {formatDuration(workout.duration_s)}
            </Text>
          </View>
        )}
        <View className="flex-row items-center gap-1">
          <Ionicons name="barbell-outline" size={14} color={colors.textSecondary} />
          <Text className="text-text-secondary text-xs">
            {exerciseCount} exercise{exerciseCount !== 1 ? "s" : ""}
          </Text>
        </View>
      </View>

      {muscleGroups.length > 0 && (
        <View className="flex-row flex-wrap gap-1 mt-2">
          {muscleGroups.slice(0, 4).map((g) => (
            <View
              key={g}
              className="bg-surface-light rounded-full px-2 py-0.5"
            >
              <Text className="text-text-secondary text-xs capitalize">{g}</Text>
            </View>
          ))}
        </View>
      )}
    </Pressable>
  );
}
