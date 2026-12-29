import { NUTRIENT_FIELDS } from "../lib/nutrients";
import type { Nutrients } from "../types";

/** Editable metric values as strings, so fields can be left blank (= 0). */
export type NutrientDraft = Record<keyof Nutrients, string>;

export function draftFromNutrients(n: Nutrients): NutrientDraft {
  const draft = {} as NutrientDraft;
  for (const f of NUTRIENT_FIELDS)
    draft[f.key] = n[f.key] > 0 ? String(n[f.key]) : "";
  return draft;
}

export function nutrientsFromDraft(draft: NutrientDraft): Nutrients {
  const out = {} as Nutrients;
  for (const f of NUTRIENT_FIELDS) {
    const v = Number(draft[f.key]);
    out[f.key] = Number.isFinite(v) && v > 0 ? v : 0;
  }
  return out;
}

/**
 * Grid of inputs for every tracked metric. Used by the common-food form
 * and the log-entry editor so both always cover the full metric set.
 */
export function NutrientFields({
  draft,
  onChange,
  idPrefix,
}: {
  draft: NutrientDraft;
  onChange: (draft: NutrientDraft) => void;
  idPrefix: string;
}) {
  return (
    <div className="nutrient-grid">
      {NUTRIENT_FIELDS.map((f) => (
        <div className="field" key={f.key}>
          <label htmlFor={`${idPrefix}-${f.key}`}>
            {f.label} ({f.unit})
          </label>
          <input
            id={`${idPrefix}-${f.key}`}
            type="number"
            inputMode="decimal"
            min={0}
            step={f.step}
            placeholder="0"
            value={draft[f.key]}
            onChange={(e) => onChange({ ...draft, [f.key]: e.target.value })}
          />
        </div>
      ))}
    </div>
  );
}
