import { View, Text, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { MuscleGroupBadge } from "./MuscleGroupBadge";
import type { Exercise } from "../types";

interface Props {
  exercise: Exercise;
  onPress?: () => void;
  showChevron?: boolean;
  showCustomBadge?: boolean;
}

export function ExerciseListItem({ exercise, onPress, showChevron = false, showCustomBadge = false }: Props) {
  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center px-4 py-3 active:bg-surface-light"
    >
      <View className="flex-1">
        <View className="flex-row items-center gap-2">
          <Text className="text-text-primary text-base font-medium">
            {exercise.name}
          </Text>
          {showCustomBadge ? (
            <View className="bg-warning/20 rounded-full px-2 py-0.5">
              <Text className="text-warning text-xs font-semibold">Custom</Text>
            </View>
          ) : null}
        </View>
        <View className="flex-row items-center gap-2 mt-1">
          <MuscleGroupBadge muscleGroup={exercise.muscle_group} />
          {exercise.exercise_type === "bodyweight" && (
            <Text className="text-text-secondary text-xs">Bodyweight</Text>
          )}
          {exercise.exercise_type === "cardio" && (
            <Text className="text-text-secondary text-xs">Cardio</Text>
          )}
        </View>
      </View>
      {showChevron && (
        <Ionicons name="chevron-forward" size={18} color="#999999" />
      )}
    </Pressable>
  );
}
