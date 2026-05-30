import { View, Text, TextInput, Pressable, Modal, ScrollView } from "react-native";
import { useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../constants/theme";

// Epley: 1RM = weight × (1 + reps / 30)
// Brzycki: 1RM = weight × 36 / (37 - reps)
// Lombardi: 1RM = weight × reps^0.1
function epley(w: number, r: number) { return w * (1 + r / 30); }
function brzycki(w: number, r: number) { return r === 1 ? w : w * (36 / (37 - r)); }
function lombardi(w: number, r: number) { return w * Math.pow(r, 0.1); }

const PERCENTAGES = [100, 95, 90, 85, 80, 75, 70, 65, 60];

interface Props {
  visible: boolean;
  onClose: () => void;
  prefillWeight?: string;
  prefillReps?: string;
}

export function OneRMCalculator({ visible, onClose, prefillWeight = "", prefillReps = "" }: Props) {
  const [weight, setWeight] = useState(prefillWeight);
  const [reps, setReps] = useState(prefillReps);

  const w = parseFloat(weight.replace(",", "."));
  const r = parseInt(reps);
  const valid = !isNaN(w) && !isNaN(r) && w > 0 && r > 0 && r <= 30;

  const estimated = valid ? Math.round((epley(w, r) + brzycki(w, r) + lombardi(w, r)) / 3) : null;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View className="flex-1 bg-background">
        {/* Header */}
        <View className="flex-row items-center px-4 pt-6 pb-4 border-b border-border">
          <Pressable onPress={onClose} className="p-1 mr-2">
            <Ionicons name="close" size={24} color={colors.textSecondary} />
          </Pressable>
          <View className="flex-1">
            <Text className="text-text-primary text-xl font-bold">1RM Calculator</Text>
            <Text className="text-text-secondary text-xs mt-0.5">Estimated one-rep max</Text>
          </View>
        </View>

        <ScrollView contentContainerStyle={{ padding: 20 }}>
          {/* Inputs */}
          <View className="flex-row gap-4 mb-6">
            <View className="flex-1">
              <Text className="text-text-secondary text-xs uppercase tracking-widest font-semibold mb-2">Weight (kg)</Text>
              <View className="bg-surface border border-border rounded-xl px-4 py-3 flex-row items-center">
                <TextInput
                  value={weight}
                  onChangeText={setWeight}
                  keyboardType="decimal-pad"
                  placeholder="e.g. 100"
                  placeholderTextColor={colors.textSecondary}
                  className="flex-1 text-text-primary text-xl font-bold"
                />
                <Text className="text-text-secondary">kg</Text>
              </View>
            </View>
            <View className="flex-1">
              <Text className="text-text-secondary text-xs uppercase tracking-widest font-semibold mb-2">Reps</Text>
              <View className="bg-surface border border-border rounded-xl px-4 py-3 flex-row items-center">
                <TextInput
                  value={reps}
                  onChangeText={setReps}
                  keyboardType="number-pad"
                  placeholder="e.g. 5"
                  placeholderTextColor={colors.textSecondary}
                  className="flex-1 text-text-primary text-xl font-bold"
                />
                <Text className="text-text-secondary">reps</Text>
              </View>
            </View>
          </View>

          {/* Result */}
          {estimated !== null ? (
            <>
              <View className="bg-accent/20 border border-accent/40 rounded-2xl p-5 items-center mb-6">
                <Text className="text-text-secondary text-sm mb-1">Estimated 1RM</Text>
                <Text className="text-text-primary text-5xl font-bold">{estimated}</Text>
                <Text className="text-text-secondary text-base mt-1">kg</Text>
                <Text className="text-text-secondary text-xs mt-2">
                  Average of Epley, Brzycki & Lombardi
                </Text>
              </View>

              {/* Percentage table */}
              <Text className="text-text-secondary text-xs uppercase tracking-widest font-semibold mb-3">
                Training Loads
              </Text>
              <View className="bg-surface rounded-2xl overflow-hidden">
                {PERCENTAGES.map((pct, i) => {
                  const load = Math.round((estimated * pct) / 100);
                  const repsAt = pct === 100 ? 1 : pct >= 95 ? 2 : pct >= 90 ? 3 : pct >= 85 ? 4 : pct >= 80 ? 5 : pct >= 75 ? 8 : pct >= 70 ? 10 : pct >= 65 ? 12 : 15;
                  return (
                    <View key={pct} className={`flex-row items-center px-4 py-3 ${i < PERCENTAGES.length - 1 ? "border-b border-border" : ""}`}>
                      <Text className="text-text-secondary text-sm w-12">{pct}%</Text>
                      <Text className="text-text-primary font-bold flex-1">{load} kg</Text>
                      <Text className="text-text-secondary text-xs">~{repsAt} reps</Text>
                    </View>
                  );
                })}
              </View>
            </>
          ) : (
            <View className="items-center py-12">
              <Ionicons name="calculator-outline" size={48} color={colors.textSecondary} />
              <Text className="text-text-secondary text-sm mt-3 text-center">
                Enter weight and reps{"\n"}to calculate your 1RM
              </Text>
            </View>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}
