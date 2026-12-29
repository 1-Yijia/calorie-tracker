import { useLocation, useNavigate } from "react-router-dom";
import { currentSlot } from "../lib/slots";
import { todayKey } from "../lib/storage";

/**
 * Persistent bottom navigation: Today | Week | ＋ Add | Foods.
 * Daily summary and limits count as part of "Today"; the log screen
 * counts as "Add".
 */
export function BottomNav() {
  const nav = useNavigate();
  const { pathname } = useLocation();

  const active =
    pathname === "/" || pathname === "/summary" || pathname === "/limits"
      ? "today"
      : pathname === "/trends"
        ? "week"
        : pathname.startsWith("/log")
          ? "add"
          : pathname === "/foods"
            ? "foods"
            : "";

  const items = [
    {
      id: "today",
      icon: "⌂",
      label: "Today",
      go: () => nav(`/?date=${todayKey()}`),
    },
    { id: "week", icon: "📊", label: "Week", go: () => nav("/trends") },
    {
      id: "add",
      icon: "+",
      label: "Add",
      go: () => nav(`/log/${currentSlot()}?date=${todayKey()}`),
    },
    { id: "foods", icon: "🥗", label: "Foods", go: () => nav("/foods") },
  ] as const;

  return (
    <nav className="bottom-nav" aria-label="Main">
      {items.map((item) => (
        <button
          key={item.id}
          className={`nav-item ${item.id === "add" ? "nav-add" : ""} ${
            active === item.id ? "active" : ""
          }`}
          aria-current={active === item.id ? "page" : undefined}
          onClick={item.go}
        >
          <span className="nav-icon" aria-hidden>
            {item.icon}
          </span>
          <span className="nav-label">{item.label}</span>
        </button>
      ))}
    </nav>
  );
}
