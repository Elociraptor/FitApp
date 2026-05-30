import type { SQLiteDatabase } from "expo-sqlite";
import { generateId } from "../utils/uuid";

export interface WeightLog {
  id: string;
  weight_kg: number;
  logged_at: string;
  notes: string | null;
}

export async function logWeight(
  db: SQLiteDatabase,
  weightKg: number,
  notes?: string
): Promise<string> {
  const id = generateId();
  const now = new Date().toISOString();
  await db.runAsync(
    "INSERT INTO weight_logs (id, weight_kg, logged_at, notes) VALUES (?, ?, ?, ?)",
    [id, weightKg, now, notes ?? null]
  );
  return id;
}

export async function getAllWeightLogs(db: SQLiteDatabase): Promise<WeightLog[]> {
  return await db.getAllAsync<WeightLog>(
    "SELECT * FROM weight_logs ORDER BY logged_at DESC"
  );
}

export async function getLatestWeight(db: SQLiteDatabase): Promise<WeightLog | null> {
  return await db.getFirstAsync<WeightLog>(
    "SELECT * FROM weight_logs ORDER BY logged_at DESC LIMIT 1"
  );
}

export async function deleteWeightLog(
  db: SQLiteDatabase,
  id: string
): Promise<void> {
  await db.runAsync("DELETE FROM weight_logs WHERE id = ?", [id]);
}
