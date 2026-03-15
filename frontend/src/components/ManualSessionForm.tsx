// src/components/ManualSessionForm.tsx
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import type { SleepSession, Mood } from "../types";
import { localDatetimeToIsoUtc } from "../lib/dates";
import MoodQuickPick from "./MoodQuickPick";
import "./ManualSessionForm.css";

// Default value for <input type="datetime-local"> as local "YYYY-MM-DDTHH:mm"
function nowLocalValue(): string {
  const d = new Date();
  d.setSeconds(0, 0);
  const offset = d.getTimezoneOffset();
  const local = new Date(d.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
}

export default function ManualSessionForm({ childId }: { childId: number }) {
  const qc = useQueryClient();

  const [startLocal, setStartLocal] = useState(nowLocalValue());
  const [endLocal, setEndLocal] = useState("");
  const [mood, setMood] = useState<Mood | "">("");
  const [note, setNote] = useState("");
  const [errorMsg, setErrorMsg] = useState<string>(""); // <-- NEW

  const createSession = useMutation({
    mutationFn: async () => {
      // --- FRONTEND VALIDATION ---
      if (!startLocal) {
        throw new Error("Start time is required");
      }
      if (!endLocal) {
        throw new Error("End time is required"); // <-- NEW: end mandatory
      }
      // Optional: ensure end >= start on client (server already checks)
      const startIso = localDatetimeToIsoUtc(startLocal);
      const endIso = localDatetimeToIsoUtc(endLocal);
      if (new Date(endIso) <= new Date(startIso)) {
        throw new Error("End time must be after start time");
      }

      const payload = {
        child_id: childId,
        start_at: startIso,
        end_at: endIso,
        kind: "nap", // default to nap; backend will override based on time window
        mood: mood || null,
        note: note || null,
      };
      return (await api.post("/sessions", payload)).data as SleepSession;
    },
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["sessions", childId] }),
        qc.invalidateQueries({ queryKey: ["sessions", "ongoing", childId] }),
        qc.invalidateQueries({ queryKey: ["recentSessions", childId] }),
      ]);
      setErrorMsg("");
      setEndLocal("");
      setNote("");
      setMood("");
    },
    onError: (err: any) => {
      const msg =
        err?.message ||
        err?.response?.data?.detail ||
        "Failed to save session";
      setErrorMsg(msg);
      console.error("POST /sessions failed", {
        message: err?.message,
        status: err?.response?.status,
        data: err?.response?.data,
      });
    },
  });

  const handleSave = async () => {
    setErrorMsg("");
    await createSession.mutateAsync();
  };

  return (
    <div className="manual-session-form">
      <div className="form-field">
        <label>
          Start <span className="required-mark">*</span>
        </label>
        <input
          type="datetime-local"
          value={startLocal}
          onChange={(e) => setStartLocal(e.target.value)}
          required
        />
      </div>

      <div className="form-field">
        <label>
          End <span className="required-mark">*</span>
        </label>
        <input
          type="datetime-local"
          value={endLocal}
          onChange={(e) => setEndLocal(e.target.value)}
          required
          min={startLocal || undefined} // helpful UX hint: end cannot be before start
        />
      </div>

      <div className="mood-section">
        <div className="mood-section-label">Mood (optional)</div>
        <MoodQuickPick
          value={mood || undefined}
          onChange={(m) => setMood(m || "")}
        />
      </div>

      <div className="form-field">
        <label>Note (optional)</label>
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. restless first hour"
        />
      </div>

      {errorMsg && (
        <p className="form-error">{errorMsg}</p>
      )}

      <button
        className="form-submit"
        onClick={handleSave}
        disabled={!startLocal || !endLocal || createSession.isPending}
      >
        {createSession.isPending ? "Saving…" : "Save session"}
      </button>
    </div>
  );
}
