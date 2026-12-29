import { useState } from "react";
import { SLOTS } from "../lib/slots";
import { nutrientSummary, scaleNutrients } from "../lib/nutrients";
import type { LogEntry, MealSlotId } from "../types";
import {
  NutrientFields,
  draftFromNutrients,
  nutrientsFromDraft,
  type NutrientDraft,
} from "./NutrientFields";

export type EntryPatch = Pick<
  LogEntry,
  "name" | "unit" | "perUnit" | "quantity" | "date" | "slot"
>;

/**
 * Full editor for one logged entry — name, quantity, time slot, date and
 * every per-serving metric. Editing here changes only this entry, unless
 * "also update the common food" is ticked.
 */
export function EntryEditSheet({
  entry,
  canUpdateCommonFood,
  showDateSlot = true,
  deleteLabel = "Delete this entry",
  onSave,
  onDelete,
  onCancel,
}: {
  entry: LogEntry;
  canUpdateCommonFood: boolean;
  showDateSlot?: boolean;
  deleteLabel?: string;
  onSave: (patch: EntryPatch, updateCommonFood: boolean) => void;
  onDelete: () => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(entry.name);
  const [unit, setUnit] = useState(entry.unit);
  const [quantity, setQuantity] = useState(String(entry.quantity));
  const [date, setDate] = useState(entry.date);
  const [slotId, setSlotId] = useState<MealSlotId>(entry.slot);
  const [updateCommon, setUpdateCommon] = useState(false);
  const [draft, setDraft] = useState<NutrientDraft>(() =>
    draftFromNutrients(entry.perUnit),
  );

  const qty = Number(quantity);
  const valid = name.trim().length > 0 && Number.isFinite(qty) && qty > 0;
  const preview = valid
    ? nutrientSummary(scaleNutrients(nutrientsFromDraft(draft), qty))
    : null;

  return (
    <div className="overlay" onClick={onCancel}>
      <form
        className="sheet"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          if (!valid) return;
          onSave(
            {
              name: name.trim(),
              unit: unit.trim() || "serving",
              perUnit: nutrientsFromDraft(draft),
              quantity: qty,
              date,
              slot: slotId,
            },
            updateCommon,
          );
        }}
      >
        <h3>Edit entry</h3>

        <div className="field">
          <label htmlFor="entry-name">Name</label>
          <input
            id="entry-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div className="nutrient-grid">
          <div className="field">
            <label htmlFor="entry-qty">Quantity</label>
            <input
              id="entry-qty"
              type="number"
              inputMode="decimal"
              min={0}
              step="0.25"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="entry-unit">Serving label</label>
            <input
              id="entry-unit"
              type="text"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
            />
          </div>
        </div>

        {showDateSlot && (
          <div className="nutrient-grid">
            <div className="field">
              <label htmlFor="entry-date">Date</label>
              <input
                id="entry-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="entry-slot">Time slot</label>
              <select
                id="entry-slot"
                className="choice"
                style={{ width: "100%" }}
                value={slotId}
                onChange={(e) => setSlotId(e.target.value as MealSlotId)}
              >
                {SLOTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.range})
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        <div className="section-title">
          Per {unit.trim() || "serving"} — leave blank if unknown
        </div>
        <NutrientFields draft={draft} onChange={setDraft} idPrefix="entry" />

        {preview && (
          <p className="muted-note" style={{ textAlign: "left" }}>
            This entry totals: <strong>{preview}</strong>
          </p>
        )}

        {canUpdateCommonFood && (
          <label className="checkrow">
            <input
              type="checkbox"
              checked={updateCommon}
              onChange={(e) => setUpdateCommon(e.target.checked)}
            />
            <span>Also update this food in common foods</span>
          </label>
        )}

        <div className="sheet-actions">
          <button type="button" className="btn ghost block" onClick={onCancel}>
            Cancel
          </button>
          <button type="submit" className="btn primary block" disabled={!valid}>
            Save changes
          </button>
        </div>
        <button
          type="button"
          className="btn danger block"
          style={{ marginTop: 10 }}
          onClick={onDelete}
        >
          {deleteLabel}
        </button>
      </form>
    </div>
  );
}
