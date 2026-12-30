import { useMemo, useState } from "react";
import { formatGrams } from "../lib/nutrients";
import { loggedOn, loggingStreak, todayKey } from "../lib/storage";
import type { Limits, Nutrients } from "../types";

const TAP_LINES = [
  "Hehe, that tickles! 🍀",
  "You came to see me! Best part of my day 💛",
  "One little log at a time, we’ve got this!",
  "I believe in you. Also, snacks?",
  "Logging buddies forever, okay?",
  "You’re doing better than you think 🌼",
];

function greeting(hour: number): string {
  if (hour < 5) return "Still up?";
  if (hour < 11) return "Good morning!";
  if (hour < 14) return "Hi hi!";
  if (hour < 18) return "Good afternoon!";
  if (hour < 22) return "Good evening!";
  return "Winding down?";
}

/** Monday-first day keys for the week containing `dateKey`. */
function weekKeys(dateKey: string): string[] {
  const [y, m, d] = dateKey.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  const monday = new Date(date);
  monday.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(monday);
    day.setDate(monday.getDate() + i);
    return todayKey(day);
  });
}

/**
 * Lucky, the app mascot. She greets you on the home screen, reacts to how
 * today is going, keeps your logging streak, and does a happy wiggle with
 * hearts when tapped — a small reason to open the app every day.
 */
export function LuckyCard({
  date,
  totals,
  limits,
  entryCount,
  onLog,
}: {
  date: string;
  totals: Nutrients;
  limits: Limits | null;
  entryCount: number;
  onLog: () => void;
}) {
  const [tapCount, setTapCount] = useState(0);
  const [burst, setBurst] = useState(0);

  const today = todayKey();
  const isToday = date === today;
  const streak = useMemo(() => loggingStreak(today), [today, entryCount]);
  const week = useMemo(() => weekKeys(today), [today, entryCount]);
  const hour = new Date().getHours();

  const proteinGoal = limits?.proteinG ?? 0;
  const proteinLeft = Math.max(0, proteinGoal - totals.proteinG);
  const overCalories =
    !!limits && limits.calories > 0 && totals.calories > limits.calories;

  let message: string;
  if (!isToday) {
    message =
      entryCount > 0
        ? "Looking back at this day with you 🌼"
        : "Nothing logged this day. That’s okay!";
  } else if (entryCount === 0) {
    message =
      hour < 11
        ? "Log breakfast with me? I’ll keep you company 🍳"
        : hour < 17
          ? "I missed you today! One little log?"
          : "Still time for a tiny log before bed 🌙";
  } else if (proteinGoal > 0 && proteinLeft <= 0) {
    message = "Protein goal smashed! I’m so proud of you 🥚✨";
  } else if (overCalories) {
    message = "Over today, and that’s okay. Tomorrow we go again 💛";
  } else if (proteinGoal > 0 && proteinLeft <= 25) {
    message = `So close — just ${formatGrams(proteinLeft)}g protein to your goal!`;
  } else {
    message = `Yay, ${entryCount} ${entryCount === 1 ? "thing" : "things"} logged today! Keep going 🌼`;
  }

  const shown = tapCount > 0 ? TAP_LINES[(tapCount - 1) % TAP_LINES.length] : message;

  function tapLucky() {
    setTapCount((c) => c + 1);
    setBurst((b) => b + 1);
  }

  return (
    <div className="card lucky-card">
      <button
        className="lucky-wrap"
        onClick={tapLucky}
        aria-label="Say hi to Lucky"
      >
        <img className="lucky-img" src="/lucky.webp" alt="Lucky" />
        {burst > 0 && (
          <span className="hearts" key={burst} aria-hidden>
            {["💛", "🍀", "🌼", "💗", "✨", "💛"].map((h, i) => (
              <span key={i} className={`heart h${i}`}>
                {h}
              </span>
            ))}
          </span>
        )}
      </button>

      <div className="lucky-main">
        <div className="lucky-top">
          <span className="lucky-name">
            {isToday ? greeting(hour) : "Hi, it’s Lucky 🍀"}
          </span>
          {streak >= 2 && (
            <span className="streak-pill">🔥 {streak}-day streak</span>
          )}
          {streak === 1 && isToday && entryCount > 0 && (
            <span className="streak-pill">🍀 Day 1 — streak started!</span>
          )}
        </div>

        <div className="speech" role="status">
          {shown}
        </div>

        <div className="week-dots" aria-label="This week's logging">
          {week.map((key, i) => {
            const done = loggedOn(key);
            const isFuture = key > today;
            return (
              <span
                key={key}
                className={`wdot ${done ? "done" : ""} ${
                  key === today ? "today" : ""
                } ${isFuture ? "future" : ""}`}
              >
                <span className="wdot-day">{"MTWTFSS"[i]}</span>
                <span className="wdot-mark">{done ? "✓" : key === today ? "🍀" : "·"}</span>
              </span>
            );
          })}
        </div>

        <button className="btn primary lucky-cta" onClick={onLog}>
          {isToday ? "Log with Lucky ＋" : "Add to this day ＋"}
        </button>
      </div>
    </div>
  );
}
