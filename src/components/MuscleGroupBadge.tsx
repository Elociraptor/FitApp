import { View, Text } from "react-native";
import { muscleGroupColors } from "../constants/theme";
import type { MuscleGroup } from "../types";

interface Props {
  muscleGroup: MuscleGroup;
  size?: "sm" | "md";
}

export function MuscleGroupBadge({ muscleGroup, size = "sm" }: Props) {
  const color = muscleGroupColors[muscleGroup] ?? "#999999";
  const label = muscleGroup.charAt(0).toUpperCase() + muscleGroup.slice(1);

  return (
    <View
      style={{ backgroundColor: color + "22", borderColor: color + "66", alignSelf: "flex-start" }}
      className={`rounded-full border ${size === "sm" ? "px-2 py-0.5" : "px-3 py-1"}`}
    >
      <Text
        style={{ color }}
        className={`font-semibold ${size === "sm" ? "text-xs" : "text-sm"}`}
      >
        {label}
      </Text>
    </View>
  );
}
