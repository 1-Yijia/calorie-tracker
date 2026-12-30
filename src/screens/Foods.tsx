import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppBar } from "../components/AppBar";
import { FoodFormSheet } from "../components/FoodFormSheet";
import { nutrientSummary } from "../lib/nutrients";
import { currentSlot } from "../lib/slots";
import {
  FAVOURITE_CAP,
  addFoodItem,
  allFoodItems,
  deleteFoodItem,
  searchFoodItems,
  todayKey,
  toggleFavourite,
  updateFoodItem,
} from "../lib/storage";
import type { FoodItem } from "../types";

/**
 * Central library of common foods. This is the one place to add, edit or
 * delete a food's per-serving metrics; logging then auto-fills from here.
 */
export default function Foods() {
  const nav = useNavigate();
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<FoodItem | null>(null);
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const foods = useMemo(
    () => (query.trim() ? searchFoodItems(query) : allFoodItems()),
    [query, tick],
  );
  const total = useMemo(() => allFoodItems().length, [tick]);

  function refresh() {
    setTick((t) => t + 1);
  }

  function star(id: string) {
    const ok = toggleFavourite(id);
    setNotice(ok ? null : `Favourites are full (max ${FAVOURITE_CAP}).`);
    refresh();
  }

  function logNow(food: FoodItem) {
    nav(`/log/${currentSlot()}?date=${todayKey()}&food=${food.id}`);
  }

  return (
    <div className="screen">
      <AppBar title="Common Foods" />
      <div className="content">
        <p className="muted-note" style={{ textAlign: "left" }}>
          Your reusable foods with per-serving metrics. Tap a food to edit its
          calories, protein, sugar and more — when you log it, everything
          fills in automatically. Tap ＋ to log it now.
        </p>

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

        <button className="btn primary block" onClick={() => setCreating(true)}>
          ＋ Add a common food
        </button>

        {notice && <p className="muted-note">{notice}</p>}

        {foods.length > 0 ? (
          <div className="list">
            {foods.map((f) => (
              <div className="result" key={f.id}>
                <button
                  className={`star ${f.favourite ? "on" : ""}`}
                  aria-label={`Favourite ${f.name}`}
                  onClick={() => star(f.id)}
                >
                  {f.favourite ? "★" : "☆"}
                </button>
                <button
                  className="info info-btn"
                  onClick={() => setEditing(f)}
                  aria-label={`Edit ${f.name}`}
                >
                  <div className="rname">{f.name}</div>
                  <div className="rmeta tnum">
                    {nutrientSummary(f.perUnit)} / {f.unit}
                  </div>
                </button>
                <button
                  className="rowicon"
                  aria-label={`Edit ${f.name}`}
                  onClick={() => setEditing(f)}
                >
                  ✎
                </button>
                <button
                  className="add"
                  aria-label={`Log ${f.name} now`}
                  onClick={() => logNow(f)}
                >
                  +
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty">
            <img className="lucky-mini" src="/lucky.webp" alt="Lucky" />
            {total === 0
              ? "No common foods yet. Add the foods you eat often — kopi-O bread, eggs, dumplings — with their metrics once, then logging them takes one tap."
              : `Nothing matches “${query.trim()}”.`}
          </div>
        )}
      </div>

      {creating && (
        <FoodFormSheet
          title="Add a common food"
          submitLabel="Save food"
          showFavourite
          onCancel={() => setCreating(false)}
          onSubmit={(r) => {
            addFoodItem({
              name: r.name,
              unit: r.unit,
              perUnit: r.perUnit,
              favourite: r.favourite,
            });
            setCreating(false);
            refresh();
          }}
        />
      )}

      {editing && (
        <FoodFormSheet
          title={`Edit “${editing.name}”`}
          submitLabel="Save changes"
          initialName={editing.name}
          initialUnit={editing.unit}
          initialPerUnit={editing.perUnit}
          initialFavourite={editing.favourite}
          showFavourite
          onCancel={() => setEditing(null)}
          onDelete={() => {
            if (
              confirm(
                `Delete “${editing.name}” from common foods? Past log entries keep their own snapshot and won't change.`,
              )
            ) {
              deleteFoodItem(editing.id);
              setEditing(null);
              refresh();
            }
          }}
          onSubmit={(r) => {
            updateFoodItem(editing.id, {
              name: r.name,
              unit: r.unit,
              perUnit: r.perUnit,
              favourite: r.favourite,
            });
            setEditing(null);
            refresh();
          }}
        />
      )}
    </div>
  );
}
