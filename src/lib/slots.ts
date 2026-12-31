import type { MealSlotId } from "../types";

export type SlotDef = {
  id: MealSlotId;
  name: string;
  range: string; // human label
  emoji: string;
};

// Just four meals — no need for six time bands.
export const SLOTS: SlotDef[] = [
  { id: "breakfast", name: "Breakfast", range: "Morning", emoji: "🍳" },
  { id: "lunch", name: "Lunch", range: "Midday", emoji: "🍱" },
  { id: "dinner", name: "Dinner", range: "Evening", emoji: "🍽️" },
  { id: "snack", name: "Snack", range: "Anytime", emoji: "🍪" },
];

const BY_ID: Record<MealSlotId, SlotDef> = Object.fromEntries(
  SLOTS.map((s) => [s.id, s]),
) as Record<MealSlotId, SlotDef>;

export function slot(id: MealSlotId): SlotDef {
  return BY_ID[id];
}

/** The meal the current local time most likely is — the default when logging. */
export function currentSlot(now = new Date()): MealSlotId {
  const h = now.getHours();
  if (h < 11) return "breakfast";
  if (h < 15) return "lunch";
  if (h < 17) return "snack";
  if (h < 22) return "dinner";
  return "snack";
}
