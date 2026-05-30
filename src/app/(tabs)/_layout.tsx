import { Tabs, useRouter } from "expo-router";
import { View, Text, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useWorkoutStore } from "../../stores/workoutStore";
import { colors } from "../../constants/theme";

// ── Active Workout Mini Bar + Tab Bar ────────────────────────────────────────

function WorkoutTabBar({ state, descriptors, navigation }: {
  state: { index: number; routes: { key: string; name: string; params?: object }[] };
  descriptors: Record<string, { options: { title?: string; tabBarIcon?: (p: { focused: boolean; color: string; size: number }) => React.ReactNode } }>;
  navigation: { emit: (e: { type: string; target: string; canPreventDefault: boolean }) => { defaultPrevented: boolean }; navigate: (name: string, params?: object) => void };
}) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { workoutId, startedAt } = useWorkoutStore();

  // Elapsed time for the mini bar
  const elapsed = startedAt
    ? Math.floor((Date.now() - startedAt.getTime()) / 1000)
    : 0;
  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");

  return (
    <View style={{ backgroundColor: colors.surface, borderTopWidth: 0.5, borderTopColor: colors.border }}>
      {/* Active workout banner */}
      {workoutId ? (
        <Pressable
          onPress={() => router.navigate(`/workout/${workoutId}` as never)}
          style={{
            flexDirection: "row",
            alignItems: "center",
            paddingHorizontal: 16,
            paddingVertical: 10,
            backgroundColor: colors.accent + "18",
            borderBottomWidth: 0.5,
            borderBottomColor: colors.accent + "40",
            gap: 10,
          }}
        >
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent }} />
          <Text style={{ color: colors.accent, fontWeight: "600", fontSize: 13, flex: 1 }}>
            Workout läuft
          </Text>
          <Text style={{ color: colors.accent, fontFamily: "monospace", fontSize: 13 }}>
            {mm}:{ss}
          </Text>
          <Ionicons name="chevron-forward" size={14} color={colors.accent} />
        </Pressable>
      ) : null}

      {/* Tab buttons */}
      <View style={{ flexDirection: "row", paddingBottom: insets.bottom }}>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const isFocused = state.index === index;
          const color = isFocused ? colors.accent : colors.textSecondary;

          const onPress = () => {
            const event = navigation.emit({
              type: "tabPress",
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name, route.params);
            }
          };

          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              style={{ flex: 1, alignItems: "center", paddingTop: 8, paddingBottom: 6 }}
            >
              {options.tabBarIcon?.({ focused: isFocused, color, size: 24 })}
              <Text style={{ color, fontSize: 10, marginTop: 2, fontWeight: isFocused ? "600" : "400" }}>
                {options.title ?? route.name}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

// ── Tab Layout ────────────────────────────────────────────────────────────────

export default function TabLayout() {
  return (
    <Tabs
      tabBar={(props) => <WorkoutTabBar {...(props as Parameters<typeof WorkoutTabBar>[0])} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "History",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="time-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="workout"
        options={{
          title: "Workout",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="add-circle" size={size + 4} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="exercises"
        options={{
          title: "Exercises",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="barbell-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="weight"
        options={{
          title: "Weight",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="scale-outline" size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
