import { View, Text, TextInput, Pressable } from "react-native";
import { Swipeable } from "react-native-gesture-handler";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { colors } from "../constants/theme";
import type { ActiveSet } from "../stores/workoutStore";
import type { ExerciseType } from "../types";

interface Props {
  set: ActiveSet;
  exerciseType?: ExerciseType;
  previousWeight?: string | null;
  previousReps?: string | null;
  onWeightChange: (value: string) => void;
  onRepsChange: (value: string) => void;
  onToggleComplete: () => void;
  onDelete: () => void;
}

export function SetRow({
  set,
  exerciseType = "weight_reps",
  previousWeight,
  previousReps,
  onWeightChange,
  onRepsChange,
  onToggleComplete,
  onDelete,
}: Props) {
  const isCardio = exerciseType === "cardio";
  const isBodyweight = exerciseType === "bodyweight";

  const col1Label = isCardio ? "min" : "kg";
  const col2Label = isCardio ? "km" : "reps";
  const col1Placeholder = previousWeight ?? col1Label;
  const col2Placeholder = previousReps ?? col2Label;

  const handleComplete = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onToggleComplete();
  };

  const handleDelete = async () => {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    onDelete();
  };

  const renderRightActions = () => (
    <Pressable
      onPress={handleDelete}
      className="bg-destructive items-center justify-center px-5 my-0.5 rounded-r-lg"
    >
      <Ionicons name="trash-outline" size={20} color="#FFFFFF" />
    </Pressable>
  );

  const prevText = () => {
    if (!previousWeight && !previousReps) return "—";
    if (isCardio) return `${previousWeight ?? "—"} min`;
    return `${previousWeight ?? "—"} × ${previousReps ?? "—"}`;
  };

  return (
    <Swipeable
      renderRightActions={renderRightActions}
      overshootRight={false}
      friction={2}
    >
      <View
        className={`flex-row items-center px-4 py-2 gap-3 bg-surface ${
          set.isCompleted ? "opacity-60" : ""
        }`}
      >
        {/* Set number */}
        <View className="w-7 items-center">
          <Text className="text-text-secondary text-sm font-bold">
            {set.setNumber}
          </Text>
        </View>

        {/* Previous */}
        <View className="w-20">
          <Text className="text-text-secondary text-xs text-center">
            {prevText()}
          </Text>
        </View>

        {/* Col 1: weight / duration */}
        {!isBodyweight ? (
          <View className="flex-1 bg-background border border-border rounded-lg px-3 py-2">
            <TextInput
              value={set.weightKg}
              onChangeText={onWeightChange}
              keyboardType="decimal-pad"
              placeholder={col1Placeholder}
              placeholderTextColor={colors.textSecondary}
              className="text-text-primary text-center text-sm font-semibold"
              editable={!set.isCompleted}
            />
          </View>
        ) : (
          <View className="flex-1 items-center justify-center">
            <Text className="text-text-secondary text-xs">BW</Text>
          </View>
        )}

        {/* Col 2: reps / distance */}
        <View className="flex-1 bg-background border border-border rounded-lg px-3 py-2">
          <TextInput
            value={set.reps}
            onChangeText={onRepsChange}
            keyboardType={isCardio ? "decimal-pad" : "number-pad"}
            placeholder={col2Placeholder}
            placeholderTextColor={colors.textSecondary}
            className="text-text-primary text-center text-sm font-semibold"
            editable={!set.isCompleted}
          />
        </View>

        {/* Complete button */}
        <Pressable
          onPress={handleComplete}
          className={`w-9 h-9 rounded-full items-center justify-center ${
            set.isCompleted ? "bg-success" : "bg-background border border-border"
          }`}
        >
          <Ionicons
            name="checkmark"
            size={18}
            color={set.isCompleted ? "#FFFFFF" : colors.textSecondary}
          />
        </Pressable>
      </View>
    </Swipeable>
  );
}
