import {
  View,
  Text,
  FlatList,
  TextInput,
  Pressable,
  Modal,
  ScrollView,
} from "react-native";
import { useState, useEffect, useMemo } from "react";
import { useSQLiteContext } from "expo-sqlite";
import { Ionicons } from "@expo/vector-icons";
import { getAllExercises } from "../db/exercises";
import { MuscleGroupBadge } from "./MuscleGroupBadge";
import { muscleGroups } from "../constants/muscleGroups";
import { colors } from "../constants/theme";
import type { Exercise, MuscleGroup } from "../types";

interface Props {
  visible: boolean;
  onClose: () => void;
  onSelect: (exercise: Exercise) => void;
}

export function ExercisePickerModal({ visible, onClose, onSelect }: Props) {
  const db = useSQLiteContext();
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [search, setSearch] = useState("");
  const [selectedGroup, setSelectedGroup] = useState<MuscleGroup | null>(null);

  useEffect(() => {
    if (visible) {
      getAllExercises(db).then(setExercises);
    }
  }, [visible, db]);

  const filtered = useMemo(() => {
    return exercises.filter((e) => {
      const matchesSearch = e.name.toLowerCase().includes(search.toLowerCase());
      const matchesGroup = selectedGroup ? e.muscle_group === selectedGroup : true;
      return matchesSearch && matchesGroup;
    });
  }, [exercises, search, selectedGroup]);

  const handleSelect = (exercise: Exercise) => {
    onSelect(exercise);
    setSearch("");
    setSelectedGroup(null);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-background">
        {/* Header */}
        <View className="flex-row items-center px-4 pt-6 pb-3 border-b border-border">
          <Text className="flex-1 text-text-primary text-xl font-bold">
            Add Exercise
          </Text>
          <Pressable onPress={onClose} className="p-1">
            <Ionicons name="close" size={24} color={colors.textSecondary} />
          </Pressable>
        </View>

        {/* Search */}
        <View className="px-4 py-3">
          <View className="flex-row items-center bg-surface border border-border rounded-xl px-3 gap-2">
            <Ionicons name="search" size={18} color={colors.textSecondary} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search exercises..."
              placeholderTextColor={colors.textSecondary}
              className="flex-1 text-text-primary py-3 text-base"
              autoFocus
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
          style={{ flexGrow: 0, flexShrink: 0 }}
          contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 8, gap: 8, alignItems: "center" }}
          className="flex-grow-0"
        >
          <Pressable
            onPress={() => setSelectedGroup(null)}
            className={`rounded-full px-4 py-1.5 border ${
              selectedGroup === null
                ? "bg-accent border-accent"
                : "bg-surface border-border"
            }`}
          >
            <Text
              className={`text-sm font-semibold ${
                selectedGroup === null ? "text-white" : "text-text-secondary"
              }`}
            >
              All
            </Text>
          </Pressable>
          {muscleGroups.map((group) => (
            <Pressable
              key={group.key}
              onPress={() =>
                setSelectedGroup(selectedGroup === group.key ? null : group.key)
              }
              className={`rounded-full px-4 py-1.5 border ${
                selectedGroup === group.key
                  ? "bg-accent border-accent"
                  : "bg-surface border-border"
              }`}
            >
              <Text
                className={`text-sm font-semibold ${
                  selectedGroup === group.key ? "text-white" : "text-text-secondary"
                }`}
              >
                {group.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* List */}
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => handleSelect(item)}
              className="flex-row items-center px-4 py-3 active:bg-surface-light"
            >
              <View className="flex-1">
                <Text className="text-text-primary text-base font-medium">
                  {item.name}
                </Text>
                <View className="mt-1">
                  <MuscleGroupBadge muscleGroup={item.muscle_group} />
                </View>
              </View>
              <Ionicons name="add-circle-outline" size={22} color={colors.accent} />
            </Pressable>
          )}
          ItemSeparatorComponent={() => <View className="h-px bg-border mx-4" />}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 40 }}
        />
      </View>
    </Modal>
  );
}
