import type {
  FoodItem,
  Limits,
  LogEntry,
  MealSlotId,
  Nutrients,
  Profile,
} from "../types";
import { proteinTargetG } from "./limits";
import {
  ZERO_NUTRIENTS,
  addNutrients,
  normalizeNutrients,
  scaleNutrients,
} from "./nutrients";

// Storage keys stay at v2 on purpose: existing on-device data (profile,
// limits, saved foods, log history) is read as-is and migrated in memory
// by the normalize* helpers below, so nothing logged so far is lost.
const K = {
  profile: "ct/profile/v2",
  limits: "ct/limits/v2",
  foods: "ct/foods/v2",
  logs: "ct/logs/v2",
};

export const FAVOURITE_CAP = 25;

/* ---------- generic helpers ---------- */

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
}

export function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto)
    return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

/** Local calendar day as "YYYY-MM-DD". */
export function todayKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/* ---------- profile + limits ---------- */

export function getProfile(): Profile | null {
  return read<Profile | null>(K.profile, null);
}
export function setProfile(p: Profile): void {
  write(K.profile, p);
}

export function getLimits(): Limits | null {
  const raw = read<Partial<Limits> | null>(K.limits, null);
  if (!raw) return null;
  // Older saved limits have no protein target; derive one from the profile.
  const profile = getProfile();
  return {
    calories: raw.calories ?? 0,
    proteinG:
      raw.proteinG ?? (profile ? proteinTargetG(profile.weightKg) : 0),
    sugarG: raw.sugarG ?? 0,
    sodiumMg: raw.sodiumMg ?? 0,
    custom: raw.custom ?? false,
  };
}
export function setLimits(l: Limits): void {
  write(K.limits, l);
}

export function isOnboarded(): boolean {
  return getProfile() !== null && getLimits() !== null;
}

/* ---------- common foods (the Foods library) ---------- */

// Older records may carry extra fields (e.g. a "source") and per-unit
// metrics with only calories/sugar/sodium. Rebuilding the object here
// drops the extras and fills missing metrics with 0.
function normalizeFood(raw: Partial<FoodItem>): FoodItem {
  return {
    id: raw.id ?? newId(),
    name: raw.name ?? "Unnamed food",
    unit: raw.unit?.trim() || "serving",
    perUnit: normalizeNutrients(raw.perUnit),
    favourite: raw.favourite ?? false,
    useCount: raw.useCount ?? 0,
    lastUsedAt: raw.lastUsedAt ?? 0,
  };
}

function readFoods(): FoodItem[] {
  return read<Partial<FoodItem>[]>(K.foods, []).map(normalizeFood);
}
function writeFoods(items: FoodItem[]): void {
  write(K.foods, items);
}

function normalize(s: string): string {
  return s.trim().toLowerCase();
}

/** Favourites first, then most recently / frequently used, then A–Z. */
function byUsefulness(a: FoodItem, b: FoodItem): number {
  return (
    Number(b.favourite) - Number(a.favourite) ||
    b.lastUsedAt - a.lastUsedAt ||
    b.useCount - a.useCount ||
    a.name.localeCompare(b.name)
  );
}

export function getFoodItem(id: string): FoodItem | undefined {
  return readFoods().find((f) => f.id === id);
}

/** Every common food, for the central Foods library screen. */
export function allFoodItems(): FoodItem[] {
  return readFoods().sort(byUsefulness);
}

/** Search common foods by name substring (empty query = all). */
export function searchFoodItems(query: string): FoodItem[] {
  const q = normalize(query);
  const items = readFoods();
  const matched = q ? items.filter((f) => normalize(f.name).includes(q)) : items;
  return matched.sort(byUsefulness);
}

export function favourites(): FoodItem[] {
  return readFoods()
    .filter((f) => f.favourite)
    .sort(byUsefulness);
}

export function favouriteCount(): number {
  return readFoods().filter((f) => f.favourite).length;
}

/** Insert a new common food. */
export function addFoodItem(
  data: Omit<FoodItem, "id" | "useCount" | "lastUsedAt" | "favourite"> &
    Partial<Pick<FoodItem, "favourite">>,
): FoodItem {
  const item: FoodItem = {
    name: data.name,
    unit: data.unit?.trim() || "serving",
    perUnit: normalizeNutrients(data.perUnit),
    id: newId(),
    favourite: data.favourite ?? false,
    useCount: 0,
    lastUsedAt: Date.now(),
  };
  writeFoods([item, ...readFoods()]);
  return item;
}

export function updateFoodItem(id: string, patch: Partial<FoodItem>): void {
  writeFoods(
    readFoods().map((f) =>
      f.id === id
        ? normalizeFood({
            ...f,
            ...patch,
            perUnit: patch.perUnit ?? f.perUnit,
          })
        : f,
    ),
  );
}

export function deleteFoodItem(id: string): void {
  writeFoods(readFoods().filter((f) => f.id !== id));
}

/** Toggle favourite; returns false (and no-ops) if it would exceed the cap. */
export function toggleFavourite(id: string): boolean {
  const items = readFoods();
  const item = items.find((f) => f.id === id);
  if (!item) return false;
  if (!item.favourite && items.filter((f) => f.favourite).length >= FAVOURITE_CAP)
    return false;
  writeFoods(
    items.map((f) => (f.id === id ? { ...f, favourite: !f.favourite } : f)),
  );
  return true;
}

export function bumpUsage(id: string, at = Date.now()): void {
  writeFoods(
    readFoods().map((f) =>
      f.id === id ? { ...f, useCount: f.useCount + 1, lastUsedAt: at } : f,
    ),
  );
}

/* ---------- log entries ---------- */

// Older versions used six time bands; fold them into the four meals.
const LEGACY_SLOTS: Record<string, MealSlotId> = {
  early: "snack",
  morning: "breakfast",
  midday: "lunch",
  afternoon: "snack",
  evening: "dinner",
  night: "snack",
};

function normalizeSlot(raw: string | undefined): MealSlotId {
  if (raw === "breakfast" || raw === "lunch" || raw === "dinner" || raw === "snack")
    return raw;
  return (raw && LEGACY_SLOTS[raw]) || "breakfast";
}

function normalizeEntry(raw: Partial<LogEntry>): LogEntry {
  return {
    id: raw.id ?? newId(),
    date: raw.date ?? todayKey(),
    slot: normalizeSlot(raw.slot),
    foodItemId: raw.foodItemId ?? "",
    name: raw.name ?? "Unnamed food",
    unit: raw.unit?.trim() || "serving",
    perUnit: normalizeNutrients(raw.perUnit),
    quantity: raw.quantity && raw.quantity > 0 ? raw.quantity : 1,
    createdAt: raw.createdAt ?? 0,
  };
}

function readLogs(): LogEntry[] {
  return read<Partial<LogEntry>[]>(K.logs, []).map(normalizeEntry);
}
function writeLogs(entries: LogEntry[]): void {
  write(K.logs, entries);
}

export function entriesForDay(date: string): LogEntry[] {
  return readLogs()
    .filter((e) => e.date === date)
    .sort((a, b) => a.createdAt - b.createdAt);
}

export function entriesForSlot(date: string, slotId: MealSlotId): LogEntry[] {
  return entriesForDay(date).filter((e) => e.slot === slotId);
}

export function addEntries(entries: LogEntry[]): void {
  if (entries.length === 0) return;
  writeLogs([...readLogs(), ...entries.map(normalizeEntry)]);
  // Bump usage on the underlying common foods (ad-hoc entries have no match).
  const now = Date.now();
  for (const e of entries) bumpUsage(e.foodItemId, now);
}

export function deleteEntry(id: string): void {
  writeLogs(readLogs().filter((e) => e.id !== id));
}

export function updateEntry(id: string, patch: Partial<LogEntry>): void {
  writeLogs(
    readLogs().map((e) =>
      e.id === id ? normalizeEntry({ ...e, ...patch }) : e,
    ),
  );
}

/* ---------- totals ---------- */

export function entryTotals(e: LogEntry): Nutrients {
  return scaleNutrients(e.perUnit, e.quantity);
}

export function sumNutrients(list: Nutrients[]): Nutrients {
  return list.reduce(addNutrients, { ...ZERO_NUTRIENTS });
}

export function slotTotals(date: string, slotId: MealSlotId): Nutrients {
  return sumNutrients(entriesForSlot(date, slotId).map(entryTotals));
}

export function dayTotals(date: string): Nutrients {
  return sumNutrients(entriesForDay(date).map(entryTotals));
}

/* ---------- streaks (for Lucky) ---------- */

export function loggedOn(date: string): boolean {
  return readLogs().some((e) => e.date === date);
}

function shiftDayKey(dateKey: string, delta: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  return todayKey(new Date(y, m - 1, d + delta));
}

/**
 * Consecutive days with at least one log entry, ending today — or
 * yesterday if today isn't logged yet, so the streak stays "alive"
 * until the day is over.
 */
export function loggingStreak(asOf = todayKey()): number {
  const days = new Set(readLogs().map((e) => e.date));
  let cursor = days.has(asOf) ? asOf : shiftDayKey(asOf, -1);
  let streak = 0;
  while (days.has(cursor)) {
    streak++;
    cursor = shiftDayKey(cursor, -1);
  }
  return streak;
}

/* ---------- backup export / import ---------- */

export type BackupSummary = { foods: number; entries: number };

/** All on-device data as one JSON string, for safekeeping off the phone. */
export function exportBackup(): string {
  const data: Record<string, unknown> = {};
  for (const [name, key] of Object.entries(K)) {
    const raw = localStorage.getItem(key);
    data[name] = raw ? JSON.parse(raw) : null;
  }
  return JSON.stringify(
    { app: "calorie-tracker", version: 2, exportedAt: new Date().toISOString(), data },
    null,
    2,
  );
}

/**
 * Replace all on-device data from a backup file. Throws on anything that
 * doesn't look like a calorie-tracker backup, leaving data untouched.
 */
export function importBackup(json: string): BackupSummary {
  const parsed = JSON.parse(json) as {
    app?: string;
    data?: Record<string, unknown>;
  };
  if (parsed.app !== "calorie-tracker" || !parsed.data)
    throw new Error("That file isn't a Calorie Tracker backup.");
  const { data } = parsed;
  if (!Array.isArray(data.foods) || !Array.isArray(data.logs))
    throw new Error("That backup is missing its foods/logs.");
  for (const [name, key] of Object.entries(K)) {
    const value = data[name];
    if (value == null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  }
  return { foods: data.foods.length, entries: data.logs.length };
}
