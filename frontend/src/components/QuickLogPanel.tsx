// src/components/QuickLogPanel.tsx
import { useEffect, useState } from "react";
import { useCurrentChild } from "../state/currentChild";
import { useActiveSession } from "../queries/sessions";
import { patchSession } from "../lib/api";
import QuickSleepAction from "./QuickSleepAction";
import MoodQuickPick from "./MoodQuickPick";
import "./QuickLogPanel.css";

export default function QuickLogPanel() {
  const { child } = useCurrentChild();
  const childId = child?.id;
  const { data: active } = useActiveSession(childId);
  const [note, setNote] = useState("");

  // When a session becomes active, optionally preload note from it
  useEffect(() => {
    if (active?.note) setNote(active.note);
    else setNote("");
  }, [active?.id]);

  // Save note as user types, but only if a session is active
  useEffect(() => {
    const sessionId = active?.id;
    if (!sessionId) return;
    const handle = setTimeout(() => {
      // fire-and-forget; you can add toast/error later
      patchSession(sessionId, { note });
    }, 500);
    return () => clearTimeout(handle);
  }, [note, active?.id]);

  return (
    <div className="quick-log-panel">
      {/* Big Start/Stop button */}
      <div className="quick-log-section">
        <QuickSleepAction />
      </div>

      {/* Mood row (optional) */}
      <div className="quick-log-section">
        <MoodQuickPick
          onChange={async (mood) => {
            if (active?.id) {
              await patchSession(active.id, { mood });
            }
          }}
          disabled={!active} // only active session can receive quick mood
        />
      </div>

      {/* Note box (optional) */}
      <div className="quick-log-section">
        <label className="quick-log-label">Note (optional)</label>
        <textarea
          className="quick-log-textarea"
          placeholder="Add a quick note..."
          value={note}
          onChange={(e) => setNote(e.target.value)}
          disabled={!active}
        />
      </div>
    </div>
  );
}
