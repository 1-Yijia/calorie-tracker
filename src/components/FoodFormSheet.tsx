import { useState } from "react";
import type { Nutrients } from "../types";
import {
  NutrientFields,
  draftFromNutrients,
  nutrientsFromDraft,
  type NutrientDraft,
} from "./NutrientFields";

export type FoodFormResult = {
  name: string;
  unit: string;
  perUnit: Nutrients;
  favourite: boolean;
  saveToLibrary: boolean;
};

const UNIT_SUGGESTIONS = [
  "serving",
  "piece",
  "whole",
  "bowl",
  "cup",
  "slice",
  "tbsp",
  "100 g",
];

/**
 * Create/edit form for a common food: name, serving label and the full
 * per-serving metric set. Also used for one-off manual entries, where
 * "Save to common foods" can be unticked.
 */
export function FoodFormSheet({
  title,
  submitLabel,
  initialName = "",
  initialUnit = "serving",
  initialPerUnit,
  initialFavourite = false,
  showFavourite = false,
  showSaveToLibrary = false,
  onSubmit,
  onCancel,
  onDelete,
}: {
  title: string;
  submitLabel: string;
  initialName?: string;
  initialUnit?: string;
  initialPerUnit?: Nutrients;
  initialFavourite?: boolean;
  showFavourite?: boolean;
  showSaveToLibrary?: boolean;
  onSubmit: (result: FoodFormResult) => void;
  onCancel: () => void;
  onDelete?: () => void;
}) {
  const [name, setName] = useState(initialName);
  const [unit, setUnit] = useState(initialUnit);
  const [favourite, setFavourite] = useState(initialFavourite);
  const [saveToLibrary, setSaveToLibrary] = useState(true);
  const [draft, setDraft] = useState<NutrientDraft>(() =>
    draftFromNutrients(
      initialPerUnit ?? {
        calories: 0,
        proteinG: 0,
        carbsG: 0,
        fatG: 0,
        fibreG: 0,
        sugarG: 0,
        sodiumMg: 0,
      },
    ),
  );

  const valid = name.trim().length > 0 && draft.calories.trim() !== "";

  return (
    <div className="overlay" onClick={onCancel}>
      <form
        className="sheet"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          if (!valid) return;
          onSubmit({
            name: name.trim(),
            unit: unit.trim() || "serving",
            perUnit: nutrientsFromDraft(draft),
            favourite,
            saveToLibrary,
          });
        }}
      >
        <h3>{title}</h3>

        <div className="field">
          <label htmlFor="food-name">Name</label>
          <input
            id="food-name"
            type="text"
            autoFocus={!initialName}
            placeholder="e.g. Kopi-O bread"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="food-unit">Serving label</label>
          <input
            id="food-unit"
            type="text"
            list="food-unit-suggestions"
            placeholder="serving"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
          />
          <datalist id="food-unit-suggestions">
            {UNIT_SUGGESTIONS.map((u) => (
              <option key={u} value={u} />
            ))}
          </datalist>
          <div className="hint">
            Metrics below are for 1 {unit.trim() || "serving"}. Logging 2
            servings doubles them automatically.
          </div>
        </div>

        <div className="section-title">Per serving — leave blank if unknown</div>
        <NutrientFields draft={draft} onChange={setDraft} idPrefix="food" />

        {showFavourite && (
          <label className="checkrow">
            <input
              type="checkbox"
              checked={favourite}
              onChange={(e) => setFavourite(e.target.checked)}
            />
            <span>★ Favourite (shows first when logging)</span>
          </label>
        )}
        {showSaveToLibrary && (
          <label className="checkrow">
            <input
              type="checkbox"
              checked={saveToLibrary}
              onChange={(e) => setSaveToLibrary(e.target.checked)}
            />
            <span>Save to common foods for next time</span>
          </label>
        )}

        <div className="sheet-actions">
          <button type="button" className="btn ghost block" onClick={onCancel}>
            Cancel
          </button>
          <button type="submit" className="btn primary block" disabled={!valid}>
            {submitLabel}
          </button>
        </div>
        {onDelete && (
          <button
            type="button"
            className="btn danger block"
            style={{ marginTop: 10 }}
            onClick={onDelete}
          >
            Delete this common food
          </button>
        )}
      </form>
    </div>
  );
}
