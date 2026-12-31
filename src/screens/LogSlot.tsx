import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { AppBar } from "../components/AppBar";
import { EntryEditSheet } from "../components/EntryEditSheet";
import { FoodFormSheet } from "../components/FoodFormSheet";
import { nutrientSummary, scaleNutrients } from "../lib/nutrients";
import { SLOTS, slot } from "../lib/slots";
import {
  FAVOURITE_CAP,
  addEntries,
  addFoodItem,
  deleteEntry,
  deleteFoodItem,
  entriesForSlot,
  entryTotals,
  favouriteCount,
  favourites,
  getFoodItem,
  newId,
  searchFoodItems,
  todayKey,
  toggleFavourite,
  updateEntry,
  updateFoodItem,
} from "../lib/storage";
import type { FoodItem, LogEntry, MealSlotId } from "../types";

type Pending = { key: string; item: FoodItem; quantity: number };
const STEP = 0.25;

/**
 * Logging screen. Pick from common foods (all metrics auto-fill and scale
 * with quantity), or add a new food with its full metrics. Entries already
 * logged in this slot can be edited in place.
 */
export default function LogSlot() {
  const nav = useNavigate();
  const { slot: slotParam } = useParams();
  const [params, setParams] = useSearchParams();
  const date = params.get("date") ?? todayKey();

  const [slotId, setSlotId] = useState<MealSlotId>(
    (SLOTS.find((s) => s.id === slotParam)?.id ?? "breakfast") as MealSlotId,
  );
  const [tab, setTab] = useState<"slot" | "fav">("slot");
  const [query, setQuery] = useState("");
  const [pending, setPending] = useState<Pending[]>([]);
  const [manualName, setManualName] = useState<string | null>(null);
  const [editingFood, setEditingFood] = useState<FoodItem | null>(null);
  const [editingEntry, setEditingEntry] = useState<LogEntry | null>(null);
  const [editingPending, setEditingPending] = useState<Pending | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const searching = query.trim().length > 0;

  // Keep the slot in sync when arriving via bottom nav / Foods "log now".
  useEffect(() => {
    const next = SLOTS.find((s) => s.id === slotParam)?.id;
    if (next) setSlotId(next);
  }, [slotParam]);

  // "?food=<id>" (from the Foods tab ＋ button) pre-adds that common food.
  const preAddedFor = useRef<string | null>(null);
  useEffect(() => {
    const foodId = params.get("food");
    if (!foodId || preAddedFor.current === foodId) return;
    preAddedFor.current = foodId;
    const item = getFoodItem(foodId);
    if (item) setPending((p) => [...p, { key: newId(), item, quantity: 1 }]);
    const next = new URLSearchParams(params);
    next.delete("food");
    setParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  const logged = useMemo(
    () => entriesForSlot(date, slotId),
    [date, slotId, tick],
  );
  const favs = useMemo(() => favourites(), [tick]);
  const favCount = useMemo(() => favouriteCount(), [tick]);
  const favIds = useMemo(() => new Set(favs.map((f) => f.id)), [favs]);
  const matches = useMemo(
    () => (searching ? searchFoodItems(query) : []),
    [query, searching, tick],
  );

  function refresh() {
    setTick((t) => t + 1);
  }

  /* ---- common food actions ---- */
  function star(id: string) {
    const ok = toggleFavourite(id);
    setNotice(ok ? null : `Favourites are full (max ${FAVOURITE_CAP}).`);
    refresh();
  }

  /* ---- pending (unsaved additions) ---- */
  function addToPending(item: FoodItem, quantity = 1) {
    setPending((p) => [...p, { key: newId(), item, quantity }]);
    setNotice(null);
  }
  function setPendingQty(key: string, q: number) {
    setPending((p) =>
      p.map((x) => (x.key === key ? { ...x, quantity: Math.max(STEP, q) } : x)),
    );
  }
  function removePending(key: string) {
    setPending((p) => p.filter((x) => x.key !== key));
  }

  /* ---- saved-entry actions ---- */
  function setEntryQty(id: string, q: number) {
    updateEntry(id, { quantity: Math.max(STEP, q) });
    refresh();
  }
  function removeEntry(entry: LogEntry) {
    if (confirm(`Delete “${entry.name}” from your log?`)) {
      deleteEntry(entry.id);
      refresh();
    }
  }

  function save() {
    const entries: LogEntry[] = pending.map((p) => ({
      id: newId(),
      date,
      slot: slotId,
      foodItemId: p.item.id,
      name: p.item.name,
      unit: p.item.unit,
      perUnit: p.item.perUnit,
      quantity: p.quantity,
      createdAt: Date.now(),
    }));
    addEntries(entries);
    setPending([]);
    // Land on the daily summary so the result (and editing) is one glance away.
    nav(`/summary?date=${date}`);
  }

  const pendingTotals = pending.reduce(
    (sum, p) => {
      const t = scaleNutrients(p.item.perUnit, p.quantity);
      return {
        calories: sum.calories + t.calories,
        proteinG: Math.round((sum.proteinG + t.proteinG) * 10) / 10,
      };
    },
    { calories: 0, proteinG: 0 },
  );

  /* ---- render helpers ---- */
  function FoodRow({ f }: { f: FoodItem }) {
    return (
      <div className="result">
        <button
          className={`star ${favIds.has(f.id) ? "on" : ""}`}
          aria-label={`Favourite ${f.name}`}
          onClick={() => star(f.id)}
        >
          {favIds.has(f.id) ? "★" : "☆"}
        </button>
        <div className="info">
          <div className="rname">{f.name}</div>
          <div className="rmeta tnum">
            {nutrientSummary(f.perUnit)} / {f.unit}
          </div>
        </div>
        <button
          className="rowicon"
          aria-label={`Edit ${f.name} in common foods`}
          onClick={() => setEditingFood(f)}
        >
          ✎
        </button>
        <button className="add" aria-label={`Add ${f.name}`} onClick={() => addToPending(f)}>
          +
        </button>
      </div>
    );
  }

  return (
    <div className="screen">
      <AppBar title="Add Food" back />
      <div className="content">
        {/* date + slot picker */}
        <div className="field" style={{ margin: 0 }}>
          <label htmlFor="log-slot">
            Logging for {date === todayKey() ? "today" : date}
          </label>
          <select
            id="log-slot"
            className="choice"
            style={{ width: "100%", fontWeight: 700 }}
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

        {/* search common foods */}
        <div className="searchrow">
          <div className="search">
            <span className="mag">⌕</span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search common foods"
              autoComplete="off"
            />
            {query && (
              <button className="clr" onClick={() => setQuery("")} aria-label="Clear">
                ×
              </button>
            )}
          </div>
        </div>

        {notice && <p className="muted-note">{notice}</p>}

        {searching ? (
          <>
            {matches.length > 0 ? (
              <div className="list">
                {matches.map((f) => (
                  <FoodRow key={f.id} f={f} />
                ))}
              </div>
            ) : (
              <p className="muted-note">
                No common food matches “{query.trim()}” yet.
              </p>
            )}
            <button
              className="add-new-row"
              onClick={() => setManualName(query.trim())}
            >
              <span>✏️</span>
              <span className="txt">
                Add “{query.trim()}” as a new food with its metrics
              </span>
            </button>
          </>
        ) : (
          <>
            <div className="tabs">
              <button
                className={tab === "slot" ? "active" : ""}
                onClick={() => setTab("slot")}
              >
                In {slot(slotId).name}
              </button>
              <button
                className={tab === "fav" ? "active" : ""}
                onClick={() => setTab("fav")}
              >
                My Favourites ({favCount}/{FAVOURITE_CAP})
              </button>
            </div>

            {tab === "slot" ? (
              logged.length > 0 ? (
                <div className="list">
                  {logged.map((e) => (
                    <div className="card pending" key={e.id}>
                      <div className="phead">
                        <button
                          className={`star ${favIds.has(e.foodItemId) ? "on" : ""}`}
                          aria-label="Favourite"
                          onClick={() => star(e.foodItemId)}
                        >
                          {favIds.has(e.foodItemId) ? "★" : "☆"}
                        </button>
                        <button
                          className="info info-btn"
                          onClick={() => setEditingEntry(e)}
                          aria-label={`Edit ${e.name}`}
                        >
                          <div className="pname">{e.name}</div>
                          <div className="pmeta tnum">
                            {nutrientSummary(entryTotals(e))} · tap to edit
                          </div>
                        </button>
                        <button
                          className="rowicon"
                          aria-label={`Edit ${e.name}`}
                          onClick={() => setEditingEntry(e)}
                        >
                          ✎
                        </button>
                        <button
                          className="trash"
                          aria-label={`Delete ${e.name}`}
                          onClick={() => removeEntry(e)}
                        >
                          🗑
                        </button>
                      </div>
                      <div className="pfoot">
                        <div className="stepper">
                          <button
                            aria-label="Less"
                            onClick={() => setEntryQty(e.id, e.quantity - STEP)}
                          >
                            −
                          </button>
                          <span className="qty tnum">{e.quantity}</span>
                          <button
                            aria-label="More"
                            onClick={() => setEntryQty(e.id, e.quantity + STEP)}
                          >
                            +
                          </button>
                          <span className="unit">{e.unit}</span>
                        </div>
                        <span className="pkcal tnum">{entryTotals(e).calories} kcal</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty">
                  <img className="lucky-mini" src="/lucky.webp" alt="Lucky" />
                  Nothing logged for {slot(slotId).name} yet. Search a common
                  food above, or pick from your favourites.
                </div>
              )
            ) : favs.length > 0 ? (
              <div className="list">
                {favs.map((f) => (
                  <FoodRow key={f.id} f={f} />
                ))}
              </div>
            ) : (
              <div className="empty">
                <img className="lucky-mini" src="/lucky.webp" alt="Lucky" />
                No favourites yet. Tap the ☆ on any common food to pin it here,
                or manage everything on the Foods tab.
              </div>
            )}
          </>
        )}

        {/* pending additions */}
        {pending.length > 0 && (
          <>
            <div className="section-title">Adding to {slot(slotId).name}</div>
            <div className="list">
              {pending.map((p) => {
                const totals = scaleNutrients(p.item.perUnit, p.quantity);
                return (
                  <div className="card pending" key={p.key}>
                    <div className="phead">
                      <button
                        className="info info-btn"
                        onClick={() => setEditingPending(p)}
                        aria-label={`Edit ${p.item.name} before saving`}
                      >
                        <div className="pname">{p.item.name}</div>
                        <div className="pmeta tnum">
                          {nutrientSummary(totals)} · tap to adjust metrics
                        </div>
                      </button>
                      <button
                        className="rowicon"
                        aria-label={`Edit ${p.item.name} before saving`}
                        onClick={() => setEditingPending(p)}
                      >
                        ✎
                      </button>
                      <button
                        className="trash"
                        aria-label={`Remove ${p.item.name}`}
                        onClick={() => removePending(p.key)}
                      >
                        🗑
                      </button>
                    </div>
                    <div className="pfoot">
                      <div className="stepper">
                        <button
                          aria-label="Less"
                          onClick={() => setPendingQty(p.key, p.quantity - STEP)}
                        >
                          −
                        </button>
                        <span className="qty tnum">{p.quantity}</span>
                        <button
                          aria-label="More"
                          onClick={() => setPendingQty(p.key, p.quantity + STEP)}
                        >
                          +
                        </button>
                        <span className="unit">{p.item.unit}</span>
                      </div>
                      <span className="pkcal tnum">{totals.calories} kcal</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {pending.length > 0 && (
        <div className="savebar">
          <div className="total tnum">
            Adding to {slot(slotId).name}:{" "}
            <strong>{pendingTotals.calories.toLocaleString()} kcal</strong>
            {pendingTotals.proteinG > 0 &&
              ` · ${pendingTotals.proteinG}g protein`}
          </div>
          <button className="btn primary block" onClick={save}>
            Save {pending.length} item{pending.length > 1 ? "s" : ""}
          </button>
        </div>
      )}

      {/* new food (manual) with full metrics */}
      {manualName !== null && (
        <FoodFormSheet
          title={`Add “${manualName}”`}
          submitLabel="Add to log"
          initialName={manualName}
          showSaveToLibrary
          onCancel={() => setManualName(null)}
          onSubmit={(r) => {
            const item = r.saveToLibrary
              ? addFoodItem({
                  name: r.name,
                  unit: r.unit,
                  perUnit: r.perUnit,
                })
              : {
                  id: newId(),
                  name: r.name,
                  unit: r.unit,
                  perUnit: r.perUnit,
                  favourite: false,
                  useCount: 0,
                  lastUsedAt: Date.now(),
                };
            addToPending(item);
            setQuery("");
            setManualName(null);
            refresh();
          }}
        />
      )}

      {/* edit a common food from search/favourites */}
      {editingFood && (
        <FoodFormSheet
          title={`Edit “${editingFood.name}”`}
          submitLabel="Save changes"
          initialName={editingFood.name}
          initialUnit={editingFood.unit}
          initialPerUnit={editingFood.perUnit}
          initialFavourite={editingFood.favourite}
          showFavourite
          onCancel={() => setEditingFood(null)}
          onDelete={() => {
            if (
              confirm(
                `Delete “${editingFood.name}” from common foods? Past log entries won't change.`,
              )
            ) {
              deleteFoodItem(editingFood.id);
              setEditingFood(null);
              refresh();
            }
          }}
          onSubmit={(r) => {
            updateFoodItem(editingFood.id, {
              name: r.name,
              unit: r.unit,
              perUnit: r.perUnit,
              favourite: r.favourite,
            });
            // Keep any pending copy of this food in sync with the edit.
            setPending((p) =>
              p.map((x) =>
                x.item.id === editingFood.id
                  ? {
                      ...x,
                      item: {
                        ...x.item,
                        name: r.name,
                        unit: r.unit,
                        perUnit: r.perUnit,
                      },
                    }
                  : x,
              ),
            );
            setEditingFood(null);
            refresh();
          }}
        />
      )}

      {/* edit an already-logged entry */}
      {editingEntry && (
        <EntryEditSheet
          entry={editingEntry}
          canUpdateCommonFood={!!getFoodItem(editingEntry.foodItemId)}
          onCancel={() => setEditingEntry(null)}
          onDelete={() => {
            deleteEntry(editingEntry.id);
            setEditingEntry(null);
            refresh();
          }}
          onSave={(patch, updateCommon) => {
            updateEntry(editingEntry.id, patch);
            if (updateCommon)
              updateFoodItem(editingEntry.foodItemId, {
                name: patch.name,
                unit: patch.unit,
                perUnit: patch.perUnit,
              });
            setEditingEntry(null);
            refresh();
          }}
        />
      )}

      {/* adjust a pending item before saving */}
      {editingPending && (
        <EntryEditSheet
          entry={{
            id: editingPending.key,
            date,
            slot: slotId,
            foodItemId: editingPending.item.id,
            name: editingPending.item.name,
            unit: editingPending.item.unit,
            perUnit: editingPending.item.perUnit,
            quantity: editingPending.quantity,
            createdAt: Date.now(),
          }}
          canUpdateCommonFood={!!getFoodItem(editingPending.item.id)}
          showDateSlot={false}
          deleteLabel="Remove from this log"
          onCancel={() => setEditingPending(null)}
          onDelete={() => {
            removePending(editingPending.key);
            setEditingPending(null);
          }}
          onSave={(patch, updateCommon) => {
            setPending((p) =>
              p.map((x) =>
                x.key === editingPending.key
                  ? {
                      ...x,
                      quantity: patch.quantity,
                      item: {
                        ...x.item,
                        name: patch.name,
                        unit: patch.unit,
                        perUnit: patch.perUnit,
                      },
                    }
                  : x,
              ),
            );
            if (updateCommon)
              updateFoodItem(editingPending.item.id, {
                name: patch.name,
                unit: patch.unit,
                perUnit: patch.perUnit,
              });
            setEditingPending(null);
            refresh();
          }}
        />
      )}
    </div>
  );
}
