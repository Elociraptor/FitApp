import {
  View,
  Text,
  Pressable,
  FlatList,
  Alert,
  Modal,
  TextInput,
  ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useFocusEffect } from "expo-router";
import { useState, useCallback } from "react";
import { Ionicons } from "@expo/vector-icons";
import { createWorkout, addExerciseToWorkout } from "../../db/workouts";
import { shareTemplate, importTemplate } from "../../utils/export";
import { createSet } from "../../db/sets";
import {
  getAllTemplates,
  getTemplateWithExercises,
  createTemplate,
  deleteTemplate,
  type Template,
} from "../../db/templates";
import { getAllExercises } from "../../db/exercises";
import { useWorkoutStore } from "../../stores/workoutStore";
import { MuscleGroupBadge } from "../../components/MuscleGroupBadge";
import { colors } from "../../constants/theme";
import type { Exercise, MuscleGroup } from "../../types";
import { muscleGroups } from "../../constants/muscleGroups";
import { generateId } from "../../utils/uuid";

// ── Create Template Modal ──────────────────────────────────────────────────

function CreateTemplateModal({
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
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [selected, setSelected] = useState<{ exercise: Exercise; sets: number }[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<MuscleGroup | null>(null);
  const [step, setStep] = useState<"name" | "exercises">("name");

  useFocusEffect(
    useCallback(() => {
      getAllExercises(db).then(setExercises);
    }, [db])
  );

  const filtered = exercises.filter((e) => {
    const matchSearch = e.name.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter ? e.muscle_group === filter : true;
    return matchSearch && matchFilter;
  });

  const toggle = (exercise: Exercise) => {
    setSelected((prev) => {
      const exists = prev.find((s) => s.exercise.id === exercise.id);
      if (exists) return prev.filter((s) => s.exercise.id !== exercise.id);
      return [...prev, { exercise, sets: 3 }];
    });
  };

  const updateSets = (exerciseId: string, sets: number) => {
    setSelected((prev) =>
      prev.map((s) => (s.exercise.id === exerciseId ? { ...s, sets } : s))
    );
  };

  const handleCreate = async () => {
    if (!name.trim()) return;
    if (selected.length === 0) {
      Alert.alert("Add exercises", "Select at least one exercise.");
      return;
    }
    await createTemplate(
      db,
      name.trim(),
      selected.map((s) => ({ id: s.exercise.id, defaultSets: s.sets }))
    );
    setName("");
    setSelected([]);
    setSearch("");
    setFilter(null);
    setStep("name");
    onCreated();
    onClose();
  };

  const handleClose = () => {
    setName("");
    setSelected([]);
    setSearch("");
    setFilter(null);
    setStep("name");
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={handleClose}>
      <View className="flex-1 bg-background">
        {/* Header */}
        <View className="flex-row items-center px-4 pt-6 pb-3 border-b border-border">
          <Pressable onPress={step === "exercises" ? () => setStep("name") : handleClose} className="p-1 mr-2">
            <Ionicons name={step === "exercises" ? "arrow-back" : "close"} size={24} color={colors.textSecondary} />
          </Pressable>
          <Text className="flex-1 text-text-primary text-xl font-bold">
            {step === "name" ? "New Template" : "Add Exercises"}
          </Text>
          {step === "exercises" && (
            <Pressable
              onPress={handleCreate}
              disabled={selected.length === 0}
              className={`bg-accent rounded-xl px-4 py-2 ${selected.length === 0 ? "opacity-40" : ""}`}
            >
              <Text className="text-white font-bold">Create</Text>
            </Pressable>
          )}
        </View>

        {step === "name" ? (
          <View className="p-4">
            <Text className="text-text-secondary text-sm mb-2">Template name</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g. Push Day"
              placeholderTextColor={colors.textSecondary}
              className="bg-surface border border-border rounded-xl px-4 py-3 text-text-primary text-base"
              autoFocus
              returnKeyType="next"
            />
            <Pressable
              onPress={() => name.trim() && setStep("exercises")}
              disabled={!name.trim()}
              className={`bg-accent rounded-xl py-4 mt-4 items-center ${!name.trim() ? "opacity-40" : ""}`}
            >
              <Text className="text-white font-bold text-base">Next: Add Exercises</Text>
            </Pressable>
          </View>
        ) : (
          <View className="flex-1">
            {/* Search */}
            <View className="px-4 py-3">
              <View className="flex-row items-center bg-surface border border-border rounded-xl px-3 gap-2">
                <Ionicons name="search" size={18} color={colors.textSecondary} />
                <TextInput
                  value={search}
                  onChangeText={setSearch}
                  placeholder="Search..."
                  placeholderTextColor={colors.textSecondary}
                  className="flex-1 text-text-primary py-2.5 text-base"
                />
              </View>
            </View>

            {/* Muscle filter */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 4, gap: 8, alignItems: "center" }}
              style={{ flexGrow: 0, flexShrink: 0 }}
            >
              {[null, ...muscleGroups.map((g) => g.key)].map((key) => (
                <Pressable
                  key={key ?? "all"}
                  onPress={() => setFilter(key as MuscleGroup | null)}
                  className={`rounded-full px-3 py-1 border ${filter === key ? "bg-accent border-accent" : "bg-surface border-border"}`}
                >
                  <Text className={`text-xs font-semibold ${filter === key ? "text-white" : "text-text-secondary"}`}>
                    {key ? key.charAt(0).toUpperCase() + key.slice(1) : "All"}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            {/* Selected summary */}
            {selected.length > 0 && (
              <View className="px-4 py-2 border-b border-border">
                <Text className="text-accent text-xs font-semibold">
                  {selected.length} exercise{selected.length !== 1 ? "s" : ""} selected
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-1">
                  <View className="flex-row gap-2">
                    {selected.map((s) => (
                      <View key={s.exercise.id} className="flex-row items-center bg-accent/20 rounded-full px-3 py-1 gap-1">
                        <Text className="text-accent text-xs font-semibold">{s.exercise.name}</Text>
                        <Pressable onPress={() => toggle(s.exercise)}>
                          <Ionicons name="close-circle" size={14} color={colors.accent} />
                        </Pressable>
                      </View>
                    ))}
                  </View>
                </ScrollView>
              </View>
            )}

            <FlatList
              data={filtered}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => {
                const isSelected = selected.some((s) => s.exercise.id === item.id);
                const selectedEntry = selected.find((s) => s.exercise.id === item.id);
                return (
                  <Pressable
                    onPress={() => toggle(item)}
                    className={`flex-row items-center px-4 py-3 active:bg-surface-light ${isSelected ? "bg-accent/10" : ""}`}
                  >
                    <View className={`w-6 h-6 rounded-full border-2 items-center justify-center mr-3 ${isSelected ? "bg-accent border-accent" : "border-border"}`}>
                      {isSelected && <Ionicons name="checkmark" size={14} color="#fff" />}
                    </View>
                    <View className="flex-1">
                      <Text className="text-text-primary font-medium">{item.name}</Text>
                      <View className="mt-0.5">
                        <MuscleGroupBadge muscleGroup={item.muscle_group} />
                      </View>
                    </View>
                    {isSelected && (
                      <View className="flex-row items-center gap-2">
                        <Pressable onPress={() => updateSets(item.id, Math.max(1, (selectedEntry?.sets ?? 3) - 1))} className="w-6 h-6 bg-surface rounded-full items-center justify-center">
                          <Ionicons name="remove" size={12} color={colors.textPrimary} />
                        </Pressable>
                        <Text className="text-text-primary font-bold w-4 text-center">{selectedEntry?.sets}</Text>
                        <Pressable onPress={() => updateSets(item.id, Math.min(10, (selectedEntry?.sets ?? 3) + 1))} className="w-6 h-6 bg-surface rounded-full items-center justify-center">
                          <Ionicons name="add" size={12} color={colors.textPrimary} />
                        </Pressable>
                        <Text className="text-text-secondary text-xs">sets</Text>
                      </View>
                    )}
                  </Pressable>
                );
              }}
              ItemSeparatorComponent={() => <View className="h-px bg-border mx-4" />}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingBottom: 40 }}
            />
          </View>
        )}
      </View>
    </Modal>
  );
}

// ── Main Screen ───────────────────────────────────────────────────────────

export default function WorkoutScreen() {
  const router = useRouter();
  const db = useSQLiteContext();
  const { workoutId } = useWorkoutStore();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [createModalVisible, setCreateModalVisible] = useState(false);

  const loadTemplates = useCallback(async () => {
    const data = await getAllTemplates(db);
    setTemplates(data);
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      loadTemplates();
    }, [loadTemplates])
  );

  const handleStartEmpty = async () => {
    const id = await createWorkout(db);
    useWorkoutStore.getState().startWorkout(id);
    router.push(`/workout/${id}`);
  };

  const handleStartFromTemplate = async (template: Template) => {
    const data = await getTemplateWithExercises(db, template.id);
    if (!data) return;

    const workoutId = await createWorkout(db);
    useWorkoutStore.getState().startWorkout(workoutId);

    for (let i = 0; i < data.exercises.length; i++) {
      const te = data.exercises[i];
      const weId = await addExerciseToWorkout(db, workoutId, te.exercise_id, i);

      const setIds: string[] = [];
      for (let s = 0; s < te.default_sets; s++) {
        const setId = await createSet(db, weId, s + 1);
        setIds.push(setId);
      }

      const exercise: Exercise = {
        id: te.exercise_id,
        name: te.exercise_name,
        muscle_group: te.muscle_group as Exercise["muscle_group"],
        exercise_type: te.exercise_type as Exercise["exercise_type"],
        is_custom: false,
        created_at: "",
      };

      useWorkoutStore.getState().addExercise(
        weId,
        exercise,
        setIds.map((id) => ({ id, weightKg: "", reps: "" }))
      );
    }

    router.push(`/workout/${workoutId}`);
  };

  const handleImportTemplate = async () => {
    try {
      const name = await importTemplate(db);
      if (name) {
        Alert.alert("Template imported", `"${name}" was added to your templates.`);
        await loadTemplates();
      }
    } catch (e: unknown) {
      Alert.alert("Import failed", e instanceof Error ? e.message : "Unknown error.");
    }
  };

  const handleShareTemplate = async (template: Template) => {
    try {
      await shareTemplate(db, template);
    } catch {
      Alert.alert("Export failed", "Could not share template.");
    }
  };

  const handleDeleteTemplate = (template: Template) => {
    Alert.alert("Delete Template", `Delete "${template.name}"?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await deleteTemplate(db, template.id);
          await loadTemplates();
        },
      },
    ]);
  };

  return (
    <View className="flex-1 bg-background">
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 56, paddingBottom: 100 }}>
        <Text className="text-text-primary text-2xl font-bold mb-6">Workout</Text>

        {/* Resume banner */}
        {workoutId && (
          <Pressable
            onPress={() => router.push(`/workout/${workoutId}`)}
            className="bg-accent/20 border border-accent rounded-2xl p-4 mb-4 flex-row items-center gap-3"
          >
            <Ionicons name="play-circle" size={28} color={colors.accent} />
            <View className="flex-1">
              <Text className="text-accent font-bold">Workout in Progress</Text>
              <Text className="text-text-secondary text-sm">Tap to resume</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.accent} />
          </Pressable>
        )}

        {/* Start empty */}
        <Pressable
          onPress={handleStartEmpty}
          className="bg-accent rounded-2xl py-4 items-center flex-row justify-center gap-3 mb-6 active:opacity-80"
        >
          <Ionicons name="add-circle-outline" size={24} color="#fff" />
          <Text className="text-white text-base font-bold">Start Empty Workout</Text>
        </Pressable>

        {/* Templates section */}
        <View className="flex-row items-center mb-3 gap-2">
          <Text className="text-text-primary font-bold text-lg flex-1">Templates</Text>
          <Pressable
            onPress={handleImportTemplate}
            className="flex-row items-center gap-1 bg-surface border border-border rounded-xl px-3 py-1.5"
          >
            <Ionicons name="cloud-upload-outline" size={15} color={colors.accent} />
            <Text className="text-accent text-sm font-semibold">Import</Text>
          </Pressable>
          <Pressable
            onPress={() => setCreateModalVisible(true)}
            className="flex-row items-center gap-1 bg-surface border border-border rounded-xl px-3 py-1.5"
          >
            <Ionicons name="add" size={16} color={colors.accent} />
            <Text className="text-accent text-sm font-semibold">New</Text>
          </Pressable>
        </View>

        {templates.length === 0 ? (
          <View className="bg-surface rounded-2xl p-6 items-center border border-dashed border-border">
            <Ionicons name="layers-outline" size={36} color={colors.textSecondary} />
            <Text className="text-text-secondary text-sm mt-3 text-center">
              No templates yet.{"\n"}Create one to quickly start a workout.
            </Text>
          </View>
        ) : (
          templates.map((template) => (
            <Pressable
              key={template.id}
              onPress={() => handleStartFromTemplate(template)}
              className="bg-surface rounded-2xl p-4 mb-3 flex-row items-center active:opacity-80"
            >
              <View className="w-10 h-10 bg-accent/20 rounded-xl items-center justify-center mr-3">
                <Ionicons name="layers-outline" size={20} color={colors.accent} />
              </View>
              <View className="flex-1">
                <Text className="text-text-primary font-bold">{template.name}</Text>
                <Text className="text-text-secondary text-xs mt-0.5">
                  Tap to start
                </Text>
              </View>
              <Pressable
                onPress={() => handleShareTemplate(template)}
                hitSlop={12}
                className="p-2"
              >
                <Ionicons name="share-outline" size={16} color={colors.textSecondary} />
              </Pressable>
              <Pressable
                onPress={() => handleDeleteTemplate(template)}
                hitSlop={12}
                className="p-2"
              >
                <Ionicons name="trash-outline" size={16} color={colors.textSecondary} />
              </Pressable>
            </Pressable>
          ))
        )}
      </ScrollView>

      <CreateTemplateModal
        visible={createModalVisible}
        onClose={() => setCreateModalVisible(false)}
        onCreated={loadTemplates}
      />
    </View>
  );
}
