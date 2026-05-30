import {
  View,
  Text,
  FlatList,
  TextInput,
  ScrollView,
  Pressable,
  Modal,
  Alert,
} from "react-native";
import { useState, useMemo, useCallback } from "react";
import { useSQLiteContext } from "expo-sqlite";
import { useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { getAllExercises, createCustomExercise } from "../../db/exercises";
import { ExerciseListItem } from "../../components/ExerciseCard";
import { OneRMCalculator } from "../../components/OneRMCalculator";
import { muscleGroups } from "../../constants/muscleGroups";
import { colors, muscleGroupColors } from "../../constants/theme";
import type { Exercise, MuscleGroup, ExerciseType } from "../../types";

const exerciseTypes: { key: ExerciseType; label: string }[] = [
  { key: "weight_reps", label: "Weight & Reps" },
  { key: "bodyweight", label: "Bodyweight" },
  { key: "cardio", label: "Cardio" },
];

function CreateExerciseModal({
  visible,
  onClose,
  onCreated,
}: {
  visible: boolean;
  onClose: () => void;
  onCreated: () => void;
}) {
  const db = useSQLiteContext();
  const [name, setName] = useState("");
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleGroup>("chest");
  const [selectedType, setSelectedType] = useState<ExerciseType>("weight_reps");
  const [saving, setSaving] = useState(false);

  const handleCreate = async () => {
    if (!name.trim()) return;
    setSaving(true);
    await createCustomExercise(db, name.trim(), selectedMuscle, selectedType);
    setName("");
    setSelectedMuscle("chest");
    setSelectedType("weight_reps");
    setSaving(false);
    onCreated();
    onClose();
  };

  const handleClose = () => {
    setName("");
    setSelectedMuscle("chest");
    setSelectedType("weight_reps");
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <View className="flex-1 bg-background">
        {/* Header */}
        <View className="flex-row items-center px-4 pt-6 pb-3 border-b border-border">
          <Pressable onPress={handleClose} className="p-1 mr-2">
            <Ionicons name="close" size={24} color={colors.textSecondary} />
          </Pressable>
          <Text className="flex-1 text-text-primary text-xl font-bold">
            New Exercise
          </Text>
          <Pressable
            onPress={handleCreate}
            disabled={!name.trim() || saving}
            className={`bg-accent rounded-xl px-4 py-2 ${!name.trim() ? "opacity-40" : ""}`}
          >
            <Text className="text-white font-bold">Create</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={{ padding: 16, gap: 20 }}>
          {/* Name */}
          <View>
            <Text className="text-text-secondary text-xs uppercase tracking-widest font-semibold mb-2">
              Exercise Name
            </Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g. Cable Lateral Raise"
              placeholderTextColor={colors.textSecondary}
              className="bg-surface border border-border rounded-xl px-4 py-3 text-text-primary text-base"
              autoFocus
              returnKeyType="done"
            />
          </View>

          {/* Muscle Group */}
          <View>
            <Text className="text-text-secondary text-xs uppercase tracking-widest font-semibold mb-2">
              Muscle Group
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {muscleGroups.map((g) => {
                const isSelected = selectedMuscle === g.key;
                const color = muscleGroupColors[g.key] ?? colors.accent;
                return (
                  <Pressable
                    key={g.key}
                    onPress={() => setSelectedMuscle(g.key)}
                    style={
                      isSelected
                        ? { backgroundColor: color + "33", borderColor: color }
                        : undefined
                    }
                    className={`rounded-full px-4 py-2 border ${
                      isSelected ? "" : "bg-surface border-border"
                    }`}
                  >
                    <Text
                      style={isSelected ? { color } : undefined}
                      className={`text-sm font-semibold ${
                        isSelected ? "" : "text-text-secondary"
                      }`}
                    >
                      {g.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Exercise Type */}
          <View>
            <Text className="text-text-secondary text-xs uppercase tracking-widest font-semibold mb-2">
              Type
            </Text>
            <View className="gap-2">
              {exerciseTypes.map((t) => (
                <Pressable
                  key={t.key}
                  onPress={() => setSelectedType(t.key)}
                  className={`flex-row items-center px-4 py-3 rounded-xl border ${
                    selectedType === t.key
                      ? "bg-accent/20 border-accent"
                      : "bg-surface border-border"
                  }`}
                >
                  <View
                    className={`w-4 h-4 rounded-full border-2 mr-3 items-center justify-center ${
                      selectedType === t.key ? "border-accent" : "border-border"
                    }`}
                  >
                    {selectedType === t.key && (
                      <View className="w-2 h-2 rounded-full bg-accent" />
                    )}
                  </View>
                  <Text
                    className={`font-semibold ${
                      selectedType === t.key ? "text-accent" : "text-text-primary"
                    }`}
                  >
                    {t.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

export default function ExercisesScreen() {
  const db = useSQLiteContext();
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [search, setSearch] = useState("");
  const [selectedGroup, setSelectedGroup] = useState<MuscleGroup | null>(null);
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [oneRMVisible, setOneRMVisible] = useState(false);

  const loadExercises = useCallback(() => {
    getAllExercises(db).then(setExercises);
  }, [db]);

  useFocusEffect(useCallback(() => { loadExercises(); }, [loadExercises]));

  const filtered = useMemo(() => {
    return exercises.filter((e) => {
      const matchesSearch = e.name.toLowerCase().includes(search.toLowerCase());
      const matchesGroup = selectedGroup ? e.muscle_group === selectedGroup : true;
      return matchesSearch && matchesGroup;
    });
  }, [exercises, search, selectedGroup]);

  return (
    <View className="flex-1 bg-background">
      {/* Header */}
      <View className="px-4 pt-14 pb-3">
        <View className="flex-row items-center mb-4">
          <Text className="text-text-primary text-2xl font-bold flex-1">
            Exercises
          </Text>
          <Pressable
            onPress={() => setOneRMVisible(true)}
            className="flex-row items-center gap-1 bg-surface border border-border rounded-xl px-3 py-1.5 mr-2"
          >
            <Ionicons name="calculator-outline" size={15} color={colors.accent} />
            <Text className="text-accent text-sm font-semibold">1RM</Text>
          </Pressable>
          <Pressable
            onPress={() => setCreateModalVisible(true)}
            className="flex-row items-center gap-1 bg-surface border border-border rounded-xl px-3 py-1.5"
          >
            <Ionicons name="add" size={16} color={colors.accent} />
            <Text className="text-accent text-sm font-semibold">New</Text>
          </Pressable>
        </View>

        {/* Search Bar */}
        <View className="flex-row items-center bg-surface border border-border rounded-xl px-3 gap-2">
          <Ionicons name="search" size={18} color={colors.textSecondary} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search exercises..."
            placeholderTextColor={colors.textSecondary}
            className="flex-1 text-text-primary py-3 text-base"
            returnKeyType="search"
          />
          {search.length > 0 && (
            <Pressable onPress={() => setSearch("")}>
              <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
            </Pressable>
          )}
        </View>
      </View>

      {/* Muscle Group Filter */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 8, gap: 8, alignItems: "center" }}
        style={{ flexGrow: 0, flexShrink: 0 }}
      >
        <Pressable
          onPress={() => setSelectedGroup(null)}
          className={`rounded-full px-4 py-1.5 border ${
            selectedGroup === null ? "bg-accent border-accent" : "bg-surface border-border"
          }`}
        >
          <Text className={`text-sm font-semibold ${selectedGroup === null ? "text-white" : "text-text-secondary"}`}>
            All
          </Text>
        </Pressable>
        {muscleGroups.map((group) => (
          <Pressable
            key={group.key}
            onPress={() => setSelectedGroup(selectedGroup === group.key ? null : group.key)}
            className={`rounded-full px-4 py-1.5 border ${
              selectedGroup === group.key ? "bg-accent border-accent" : "bg-surface border-border"
            }`}
          >
            <Text className={`text-sm font-semibold ${selectedGroup === group.key ? "text-white" : "text-text-secondary"}`}>
              {group.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* Results count */}
      <View className="px-4 pb-2">
        <Text className="text-text-secondary text-xs">
          {filtered.length} exercise{filtered.length !== 1 ? "s" : ""}
        </Text>
      </View>

      {/* Exercise List */}
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ExerciseListItem
            exercise={item}
            showChevron
            showCustomBadge={!!item.is_custom}
          />
        )}
        ItemSeparatorComponent={() => <View className="h-px bg-border mx-4" />}
        ListEmptyComponent={
          <View className="flex-1 items-center justify-center py-20">
            <Ionicons name="barbell-outline" size={48} color={colors.textSecondary} />
            <Text className="text-text-secondary text-base mt-4">No exercises found</Text>
            <Pressable
              onPress={() => setCreateModalVisible(true)}
              className="mt-3 flex-row items-center gap-1"
            >
              <Ionicons name="add-circle-outline" size={16} color={colors.accent} />
              <Text className="text-accent text-sm">Create it</Text>
            </Pressable>
          </View>
        }
        contentContainerStyle={{ paddingBottom: 100 }}
      />

      <CreateExerciseModal
        visible={createModalVisible}
        onClose={() => setCreateModalVisible(false)}
        onCreated={loadExercises}
      />
      <OneRMCalculator
        visible={oneRMVisible}
        onClose={() => setOneRMVisible(false)}
      />
    </View>
  );
}
