import { formatGrams } from "../lib/nutrients";
import type { Limits, Nutrients } from "../types";

function status(consumed: number, limit: number, goal: boolean): string {
  if (limit <= 0) return "";
  const pct = consumed / limit;
  if (goal) return pct >= 1 ? "good" : "";
  if (pct > 1) return "over";
  if (pct >= 0.9) return "warn";
  return "";
}

function Bar({
  label,
  consumed,
  limit,
  goal = false,
}: {
  label: string;
  consumed: number;
  limit: number;
  /** Protein is a target to reach, not a cap to stay under. */
  goal?: boolean;
}) {
  const pct = limit > 0 ? Math.min(100, (consumed / limit) * 100) : 0;
  return (
    <div className="nrow">
      <div className="nrow-top">
        <span className="label">{label}</span>
        <span className="val tnum">
          {formatGrams(consumed)}{" "}
          <span className="lim">/ {limit.toLocaleString()}</span>
        </span>
      </div>
      <div className={`bar ${status(consumed, limit, goal)}`}>
        <span style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function NutrientCard({
  totals,
  limits,
  onEditLimits,
  onViewSummary,
}: {
  totals: Nutrients;
  limits: Limits;
  onEditLimits: () => void;
  onViewSummary: () => void;
}) {
  return (
    <div className="card">
      <div className="nutri">
        <h2>Nutrients intake</h2>
        <Bar label="Calories" consumed={totals.calories} limit={limits.calories} />
        <Bar
          label="Protein (g)"
          consumed={totals.proteinG}
          limit={limits.proteinG}
          goal
        />
        <Bar label="Sugar (g)" consumed={totals.sugarG} limit={limits.sugarG} />
        <Bar
          label="Sodium (mg)"
          consumed={totals.sodiumMg}
          limit={limits.sodiumMg}
        />
      </div>
      <div className="card-actions">
        <button onClick={onEditLimits}>Edit daily limits</button>
        <button onClick={onViewSummary}>View daily summary</button>
      </div>
    </div>
  );
}
