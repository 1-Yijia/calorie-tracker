export type Goal = "monitor" | "lose" | "gain";
export type Sex = "female" | "male";
export type Activity =
  | "sedentary"
  | "light"
  | "moderate"
  | "active"
  | "very_active";

export type MealSlotId =
  | "early"
  | "morning"
  | "midday"
  | "afternoon"
  | "evening"
  | "night";

/**
 * The full set of metrics tracked for a food / log entry.
 * Older saved data may only have calories, sugarG and sodiumMg;
 * storage normalizes missing fields to 0 on read.
 */
export type Nutrients = {
  calories: number; // kcal
  proteinG: number; // grams
  carbsG: number; // grams
  fatG: number; // grams
  fibreG: number; // grams
  sugarG: number; // grams
  sodiumMg: number; // milligrams
};

export type Profile = {
  goal: Goal;
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  activity: Activity;
};

/** Daily targets. Only these four have limits; the rest are tracked as totals. */
export type Limits = {
  calories: number; // kcal
  proteinG: number; // grams (a goal to reach, not a cap)
  sugarG: number; // grams
  sodiumMg: number; // milligrams
  /** true if the user hand-edited limits away from the computed values. */
  custom: boolean;
};

/**
 * A common food: a reusable definition with per-serving metrics.
 * Managed centrally on the Foods tab; selecting one while logging
 * auto-fills all of its metrics.
 */
export type FoodItem = {
  id: string;
  name: string;
  unit: string; // serving label: "serving" | "piece" | "bowl" | "cup" | "100 g" ...
  perUnit: Nutrients; // metrics for ONE unit/serving
  favourite: boolean;
  useCount: number;
  lastUsedAt: number;
};

/** One logged consumption. Snapshots the item so later edits don't rewrite history. */
export type LogEntry = {
  id: string;
  date: string; // "YYYY-MM-DD" (local day)
  slot: MealSlotId;
  foodItemId: string;
  name: string;
  unit: string;
  perUnit: Nutrients;
  quantity: number; // number of units/portions
  createdAt: number;
};
