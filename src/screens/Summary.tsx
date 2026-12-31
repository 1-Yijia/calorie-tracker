import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AppBar } from "../components/AppBar";
import { EntryEditSheet } from "../components/EntryEditSheet";
import { formatGrams, nutrientSummary } from "../lib/nutrients";
import { SLOTS, currentSlot } from "../lib/slots";
import {
  dayTotals,
  deleteEntry,
  entriesForSlot,
  entryTotals,
  getFoodItem,
  todayKey,
  updateEntry,
  updateFoodItem,
} from "../lib/storage";
import type { LogEntry } from "../types";

function shiftDay(dateKey: string, delta: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  return todayKey(new Date(y, m - 1, d + delta));
}

function prettyDate(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/**
 * Daily summary timeline. Every entry is tappable to edit it directly
 * (quantity, slot, date, all metrics) — no more delete-and-relog.
 */
export default function Summary() {
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const date = params.get("date") ?? todayKey();
  const [editing, setEditing] = useState<LogEntry | null>(null);
  const [tick, setTick] = useState(0);

  void tick; // re-read storage on each render after an edit/delete
  const total = dayTotals(date);
  const isToday = date === todayKey();

  function refresh() {
    setTick((t) => t + 1);
  }

  function remove(entry: LogEntry) {
    if (confirm(`Delete “${entry.name}” from your log?`)) {
      deleteEntry(entry.id);
      refresh();
    }
  }

  const extraTotals = [
    total.carbsG > 0 && `${formatGrams(total.carbsG)}g carbs`,
    total.fatG > 0 && `${formatGrams(total.fatG)}g fat`,
    total.fibreG > 0 && `${formatGrams(total.fibreG)}g fibre`,
  ].filter(Boolean) as string[];

  return (
    <div className="screen">
      <AppBar
        title="Daily Summary"
        back
        right={
          <button
            className="iconbtn"
            aria-label="Add food"
            onClick={() =>
              nav(`/log/${isToday ? currentSlot() : "breakfast"}?date=${date}`)
            }
          >
            +
          </button>
        }
      />
      <div className="content">
        <div className="datebar">
          <button
            className="iconbtn"
            aria-label="Previous day"
            onClick={() => setParams({ date: shiftDay(date, -1) })}
          >
            ‹
          </button>
          <span className="day">{prettyDate(date)}</span>
          <button
            className="iconbtn"
            aria-label="Next day"
            disabled={isToday}
            onClick={() => setParams({ date: shiftDay(date, 1) })}
          >
            ›
          </button>
        </div>

        <div className="big-total">
          <div className="n tnum">{total.calories.toLocaleString()}</div>
          <div className="u">total calories consumed</div>
          <div className="u tnum" style={{ marginTop: 6 }}>
            {formatGrams(total.proteinG)}g protein · {formatGrams(total.sugarG)}g
            sugar · {total.sodiumMg.toLocaleString()}mg sodium
          </div>
          {extraTotals.length > 0 && (
            <div className="u tnum" style={{ marginTop: 2 }}>
              {extraTotals.join(" · ")}
            </div>
          )}
          <div className="u" style={{ marginTop: 8, fontSize: 13 }}>
            Tap any item to edit it
          </div>
        </div>

        <div className="timeline">
          {SLOTS.map((s) => {
            const entries = entriesForSlot(date, s.id);
            const kcal = entries.reduce(
              (sum, e) => sum + entryTotals(e).calories,
              0,
            );
            const has = entries.length > 0;
            return (
              <div className="tl-item" key={s.id}>
                <span className={`tl-dot ${has ? "filled" : ""}`} />
                {has ? (
                  <div className="tl-card">
                    <div className="tl-head">
                      <span className="lbl">
                        {s.name} <span className="rng">· {s.range}</span>
                      </span>
                      <span className="kc tnum">{kcal} kcal</span>
                      <button
                        className="tl-add-btn"
                        onClick={() => nav(`/log/${s.id}?date=${date}`)}
                        aria-label={`Add food to ${s.name}`}
                      >
                        ＋ add
                      </button>
                    </div>
                    {entries.map((e) => (
                      <div className="tl-line" key={e.id}>
                        <button
                          className="tl-main"
                          onClick={() => setEditing(e)}
                          aria-label={`Edit ${e.name}`}
                        >
                          <span className="tl-name">
                            {e.name}{" "}
                            <span className="qn tnum">
                              × {e.quantity} {e.unit}
                            </span>{" "}
                            <span className="tl-edit-hint" aria-hidden>
                              ✎
                            </span>
                          </span>
                          <span className="tl-meta tnum">
                            {nutrientSummary(entryTotals(e))}
                          </span>
                        </button>
                        <button
                          className="trash"
                          aria-label={`Delete ${e.name}`}
                          onClick={() => remove(e)}
                        >
                          🗑
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <button
                    className="tl-empty tl-empty-btn"
                    onClick={() => nav(`/log/${s.id}?date=${date}`)}
                    aria-label={`Add food to ${s.name}`}
                  >
                    <span className="rng">
                      {s.name} · {s.range}
                    </span>
                    <span className="tl-add-hint">＋ add</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {editing && (
        <EntryEditSheet
          entry={editing}
          canUpdateCommonFood={!!getFoodItem(editing.foodItemId)}
          onCancel={() => setEditing(null)}
          onDelete={() => {
            deleteEntry(editing.id);
            setEditing(null);
            refresh();
          }}
          onSave={(patch, updateCommon) => {
            updateEntry(editing.id, patch);
            if (updateCommon)
              updateFoodItem(editing.foodItemId, {
                name: patch.name,
                unit: patch.unit,
                perUnit: patch.perUnit,
              });
            setEditing(null);
            // If the entry moved to another day, follow it there.
            if (patch.date !== date) setParams({ date: patch.date });
            refresh();
          }}
        />
      )}
    </div>
  );
}
