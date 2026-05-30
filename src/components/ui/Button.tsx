import { Pressable, Text, ActivityIndicator } from "react-native";
import { colors } from "../../constants/theme";

interface Props {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "destructive" | "ghost";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
}

const variantStyles = {
  primary: "bg-accent",
  secondary: "bg-surface-light border border-border",
  destructive: "bg-destructive",
  ghost: "bg-transparent",
};

const variantTextStyles = {
  primary: "text-white",
  secondary: "text-text-primary",
  destructive: "text-white",
  ghost: "text-accent",
};

const sizeStyles = {
  sm: "py-2 px-4 rounded-lg",
  md: "py-3 px-6 rounded-xl",
  lg: "py-4 px-8 rounded-xl",
};

const sizeTextStyles = {
  sm: "text-sm font-semibold",
  md: "text-base font-semibold",
  lg: "text-lg font-bold",
};

export function Button({
  label,
  onPress,
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  fullWidth = false,
}: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      className={`flex-row items-center justify-center gap-2 ${variantStyles[variant]} ${sizeStyles[size]} ${fullWidth ? "w-full" : ""} active:opacity-70 ${disabled ? "opacity-40" : ""}`}
    >
      {loading && <ActivityIndicator size="small" color={colors.textPrimary} />}
      <Text className={`${variantTextStyles[variant]} ${sizeTextStyles[size]}`}>
        {label}
      </Text>
    </Pressable>
  );
}
