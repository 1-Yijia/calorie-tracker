import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppBar } from "../components/AppBar";
import { ProfileForm } from "../components/ProfileForm";
import {
  exportBackup,
  getLimits,
  getProfile,
  importBackup,
  setLimits,
  setProfile,
  todayKey,
} from "../lib/storage";
import type { Profile } from "../types";

const FALLBACK: Profile = {
  goal: "lose",
  sex: "female",
  age: 30,
  heightCm: 165,
  weightKg: 60,
  activity: "moderate",
};

export default function EditLimits() {
  const nav = useNavigate();
  const profile = getProfile() ?? FALLBACK;
  const limits = getLimits() ?? undefined;
  const fileRef = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState<string | null>(null);

  async function downloadBackup() {
    const name = `calorie-tracker-backup-${todayKey()}.json`;
    const file = new File([exportBackup()], name, { type: "application/json" });
    // On iPhone the share sheet is the reliable way to save a file
    // (Files app, AirDrop, etc.); fall back to a plain download elsewhere.
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: "Calorie Tracker backup" });
      } catch {
        /* user cancelled the share sheet */
      }
      return;
    }
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function restoreBackup(file: File) {
    try {
      const text = await file.text();
      if (
        !window.confirm(
          "Restore this backup? It replaces your current foods, logs and targets on this device.",
        )
      )
        return;
      const { foods, entries } = importBackup(text);
      setNote(`Restored ${foods} foods and ${entries} log entries 🍀 Reloading…`);
      setTimeout(() => window.location.assign("/"), 900);
    } catch (err) {
      setNote(err instanceof Error ? err.message : "Couldn't read that file.");
    }
  }

  return (
    <div className="screen">
      <AppBar title="Daily Limits" back />
      <div className="content">
        <p className="muted-note" style={{ textAlign: "left" }}>
          Targets update automatically from your profile. Edit any number to set it
          manually.
        </p>
        <ProfileForm
          initialProfile={profile}
          initialLimits={limits}
          allowOverride
          submitLabel="Save"
          onSubmit={(p, l) => {
            setProfile(p);
            setLimits(l);
            nav(-1);
          }}
        />

        <div className="card" style={{ marginTop: 16 }}>
          <h3 className="card-title">🍀 Backup my data</h3>
          <p className="muted-note" style={{ textAlign: "left", marginTop: 0 }}>
            Your logs live only on this phone. Export a backup before deleting
            or re-adding the home-screen app (for example to refresh its icon),
            then import it back if your data is gone.
          </p>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button className="btn primary" onClick={downloadBackup}>
              Export backup
            </button>
            <button className="btn" onClick={() => fileRef.current?.click()}>
              Import backup
            </button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            style={{ display: "none" }}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void restoreBackup(file);
            }}
          />
          {note && (
            <p className="muted-note" style={{ textAlign: "left" }}>
              {note}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
