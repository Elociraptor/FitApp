import {
  View,
  Text,
  TextInput,
  Pressable,
  FlatList,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { useState, useCallback } from "react";
import { useSQLiteContext } from "expo-sqlite";
import { useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { format } from "date-fns";
import {
  logWeight,
  getAllWeightLogs,
  deleteWeightLog,
  type WeightLog,
} from "../../db/weightLogs";
import { colors } from "../../constants/theme";

function WeightChart({ logs }: { logs: WeightLog[] }) {
  if (logs.length < 2) return null;

  const chartLogs = [...logs].reverse(); // oldest first
  const weights = chartLogs.map((l) => l.weight_kg);
  const min = Math.min(...weights) - 1;
  const max = Math.max(...weights) + 1;
  const range = max - min || 1;
  const CHART_HEIGHT = 120;
  const CHART_WIDTH_PER_POINT = 40;

  const points = chartLogs.map((log, i) => ({
    x: i * CHART_WIDTH_PER_POINT,
    y: CHART_HEIGHT - ((log.weight_kg - min) / range) * CHART_HEIGHT,
    weight: log.weight_kg,
  }));

  const chartWidth = Math.max(points.length * CHART_WIDTH_PER_POINT, 300);

  return (
    <View className="bg-surface rounded-2xl p-4 mb-4">
      <Text className="text-text-secondary text-xs font-semibold mb-3 uppercase tracking-widest">
        Trend
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={{ width: chartWidth, height: CHART_HEIGHT + 24 }}>
          {/* Grid lines */}
          {[0, 0.5, 1].map((ratio) => (
            <View
              key={ratio}
              style={{
                position: "absolute",
                top: ratio * CHART_HEIGHT,
                left: 0,
                right: 0,
                height: 1,
                backgroundColor: colors.border,
              }}
            />
          ))}

          {/* Line segments */}
          {points.slice(0, -1).map((p, i) => {
            const next = points[i + 1];
            const dx = next.x - p.x;
            const dy = next.y - p.y;
            const length = Math.sqrt(dx * dx + dy * dy);
            const angle = Math.atan2(dy, dx) * (180 / Math.PI);
            return (
              <View
                key={i}
                style={{
                  position: "absolute",
                  left: p.x,
                  top: p.y,
                  width: length,
                  height: 2,
                  backgroundColor: colors.accent,
                  transformOrigin: "0 50%",
                  transform: [{ rotate: `${angle}deg` }],
                }}
              />
            );
          })}

          {/* Dots + labels */}
          {points.map((p, i) => (
            <View key={i} style={{ position: "absolute", left: p.x - 4, top: p.y - 4 }}>
              <View
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: colors.accent,
                }}
              />
              <Text
                style={{
                  color: colors.textSecondary,
                  fontSize: 9,
                  marginTop: 4,
                  textAlign: "center",
                  width: 32,
                  marginLeft: -12,
                }}
              >
                {p.weight}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

export default function WeightScreen() {
  const db = useSQLiteContext();
  const [logs, setLogs] = useState<WeightLog[]>([]);
  const [input, setInput] = useState("");
  const [saving, setSaving] = useState(false);

  const loadLogs = useCallback(async () => {
    const data = await getAllWeightLogs(db);
    setLogs(data);
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      loadLogs();
    }, [loadLogs])
  );

  const handleSave = async () => {
    const value = parseFloat(input.replace(",", "."));
    if (isNaN(value) || value <= 0 || value > 500) {
      Alert.alert("Invalid weight", "Please enter a valid weight in kg.");
      return;
    }
    setSaving(true);
    await logWeight(db, value);
    setInput("");
    await loadLogs();
    setSaving(false);
  };

  const handleDelete = (log: WeightLog) => {
    Alert.alert(
      "Delete Entry",
      `Remove ${log.weight_kg} kg entry?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            await deleteWeightLog(db, log.id);
            await loadLogs();
          },
        },
      ]
    );
  };

  const latest = logs[0];
  const previous = logs[1];
  const diff =
    latest && previous ? latest.weight_kg - previous.weight_kg : null;

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-background"
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <FlatList
        data={logs}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={
          <View className="px-4 pt-14">
            <Text className="text-text-primary text-2xl font-bold mb-6">
              Weight
            </Text>

            {/* Current weight card */}
            {latest && (
              <View className="bg-surface rounded-2xl p-5 mb-4 flex-row items-center">
                <View className="flex-1">
                  <Text className="text-text-secondary text-xs uppercase tracking-widest font-semibold">
                    Current Weight
                  </Text>
                  <View className="flex-row items-baseline gap-1 mt-1">
                    <Text className="text-text-primary text-4xl font-bold">
                      {latest.weight_kg}
                    </Text>
                    <Text className="text-text-secondary text-lg">kg</Text>
                  </View>
                  <Text className="text-text-secondary text-xs mt-1">
                    {format(new Date(latest.logged_at), "EEE, MMM d · HH:mm")}
                  </Text>
                </View>
                {diff !== null && (
                  <View
                    className={`px-3 py-1.5 rounded-full ${
                      diff < 0
                        ? "bg-success/20"
                        : diff > 0
                        ? "bg-destructive/20"
                        : "bg-surface-light"
                    }`}
                  >
                    <Text
                      className={`font-bold text-sm ${
                        diff < 0
                          ? "text-success"
                          : diff > 0
                          ? "text-destructive"
                          : "text-text-secondary"
                      }`}
                    >
                      {diff > 0 ? "+" : ""}
                      {diff.toFixed(1)} kg
                    </Text>
                  </View>
                )}
              </View>
            )}

            {/* Chart */}
            <WeightChart logs={logs} />

            {/* Log input */}
            <View className="bg-surface rounded-2xl p-4 mb-6">
              <Text className="text-text-secondary text-xs uppercase tracking-widest font-semibold mb-3">
                Log Weight
              </Text>
              <View className="flex-row gap-3 items-center">
                <View className="flex-1 flex-row items-center bg-background border border-border rounded-xl px-4 gap-2">
                  <TextInput
                    value={input}
                    onChangeText={setInput}
                    keyboardType="decimal-pad"
                    placeholder="e.g. 75.5"
                    placeholderTextColor={colors.textSecondary}
                    className="flex-1 text-text-primary text-xl font-bold py-3"
                    returnKeyType="done"
                    onSubmitEditing={handleSave}
                  />
                  <Text className="text-text-secondary font-semibold">kg</Text>
                </View>
                <Pressable
                  onPress={handleSave}
                  disabled={saving || !input}
                  className={`bg-accent rounded-xl px-5 py-3 active:opacity-80 ${
                    !input ? "opacity-40" : ""
                  }`}
                >
                  <Ionicons name="add" size={24} color="#FFFFFF" />
                </Pressable>
              </View>
            </View>

            {logs.length > 0 && (
              <Text className="text-text-secondary text-xs uppercase tracking-widest font-semibold mb-2 px-1">
                History
              </Text>
            )}
          </View>
        }
        renderItem={({ item }) => (
          <View className="flex-row items-center px-4 py-3 mx-4 mb-2 bg-surface rounded-xl">
            <View className="flex-1">
              <Text className="text-text-primary font-bold text-base">
                {item.weight_kg} kg
              </Text>
              <Text className="text-text-secondary text-xs mt-0.5">
                {format(new Date(item.logged_at), "EEE, MMM d · HH:mm")}
              </Text>
            </View>
            <Pressable
              onPress={() => handleDelete(item)}
              hitSlop={12}
              className="p-2 active:opacity-50"
            >
              <Ionicons name="trash-outline" size={18} color={colors.destructive} />
            </Pressable>
          </View>
        )}
        ListEmptyComponent={
          <View className="items-center py-16 px-8">
            <Ionicons name="scale-outline" size={52} color={colors.textSecondary} />
            <Text className="text-text-secondary text-lg mt-4 font-medium text-center">
              No weight entries yet
            </Text>
            <Text className="text-text-secondary text-sm mt-1 text-center">
              Log your first weight above
            </Text>
          </View>
        }
        contentContainerStyle={{ paddingBottom: 120 }}
      />
    </KeyboardAvoidingView>
  );
}
