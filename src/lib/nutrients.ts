import type { Nutrients } from "../types";

export const ZERO_NUTRIENTS: Nutrients = {
  calories: 0,
  proteinG: 0,
  carbsG: 0,
  fatG: 0,
  fibreG: 0,
  sugarG: 0,
  sodiumMg: 0,
};

export type NutrientField = {
  key: keyof Nutrients;
  label: string;
  unit: string;
  /** Short label used in one-line summaries, e.g. "P 12g". */
  short: string;
  step: string;
  /** Gram fields keep one decimal; calories/sodium are whole numbers. */
  decimals: 0 | 1;
};

export const NUTRIENT_FIELDS: NutrientField[] = [
  { key: "calories", label: "Calories", unit: "kcal", short: "", step: "1", decimals: 0 },
  { key: "proteinG", label: "Protein", unit: "g", short: "P", step: "0.1", decimals: 1 },
  { key: "carbsG", label: "Carbs", unit: "g", short: "C", step: "0.1", decimals: 1 },
  { key: "fatG", label: "Fat", unit: "g", short: "F", step: "0.1", decimals: 1 },
  { key: "fibreG", label: "Fibre", unit: "g", short: "Fibre", step: "0.1", decimals: 1 },
  { key: "sugarG", label: "Sugar", unit: "g", short: "Sugar", step: "0.1", decimals: 1 },
  { key: "sodiumMg", label: "Sodium", unit: "mg", short: "Sodium", step: "1", decimals: 0 },
];

function clean(value: unknown, decimals: 0 | 1): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n) || n <= 0) return 0;
  const factor = decimals === 0 ? 1 : 10;
  return Math.round(n * factor) / factor;
}

/**
 * Fill in any missing metrics with 0 and drop unknown fields.
 * This is what migrates older saved foods/entries (calories/sugar/sodium
 * only) to the full metric set without losing anything.
 */
export function normalizeNutrients(
  raw: Partial<Nutrients> | null | undefined,
): Nutrients {
  const out = { ...ZERO_NUTRIENTS };
  if (!raw) return out;
  for (const f of NUTRIENT_FIELDS) out[f.key] = clean(raw[f.key], f.decimals);
  return out;
}

/** Metrics for `quantity` servings of something with these per-unit metrics. */
export function scaleNutrients(perUnit: Nutrients, quantity: number): Nutrients {
  const out = { ...ZERO_NUTRIENTS };
  for (const f of NUTRIENT_FIELDS)
    out[f.key] = clean(perUnit[f.key] * quantity, f.decimals);
  return out;
}

export function addNutrients(a: Nutrients, b: Nutrients): Nutrients {
  const out = { ...ZERO_NUTRIENTS };
  for (const f of NUTRIENT_FIELDS)
    out[f.key] = clean(a[f.key] + b[f.key], f.decimals);
  return out;
}

/** "12" for whole grams, "12.5" otherwise — no trailing ".0". */
export function formatGrams(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

/**
 * One-line metric summary, e.g. "310 kcal · P 12g · C 40g · Sugar 5g".
 * Zero metrics are omitted (except calories, which always shows).
 */
export function nutrientSummary(n: Nutrients): string {
  const parts = [`${Math.round(n.calories).toLocaleString()} kcal`];
  for (const f of NUTRIENT_FIELDS.slice(1)) {
    const v = n[f.key];
    if (v > 0)
      parts.push(
        f.unit === "mg"
          ? `${f.short} ${Math.round(v).toLocaleString()}mg`
          : `${f.short} ${formatGrams(v)}g`,
      );
  }
  return parts.join(" · ");
}
