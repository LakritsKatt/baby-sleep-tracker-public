// src/components/SleepSessions.tsx
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";
import { useRecentSessionsWithSettings } from "../queries/sessions";
import { formatDuration, formatSessionTime } from "../lib/dates";
import type { SleepSession, Mood } from "../types";
import EmptyState from "./EmptyState";
import LoadingSkeleton from "./LoadingSkeleton";
import "./SleepSessions.css";

// Helper to show emoji in the list (read-only)
const MOODS: Array<{ key: Mood; emoji: string; label: string }> = [
  { key: "calm",      emoji: "😌", label: "Calm" },
  { key: "upset",     emoji: "😭", label: "Upset" },
  { key: "overtired", emoji: "🥱", label: "Overtired" },
];

const moodEmoji = (m?: Mood | null) =>
  MOODS.find((x) => x.key === m)?.emoji ?? null;

export function SleepSessions({ childId }: { childId: number }) {
  // live "clock" that ticks every minute (for ongoing durations)
  const [nowMs, setNowMs] = useState<number>(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  // Sessions list - uses user's preferred window setting
  const { data: sessions, isLoading, error } = useRecentSessionsWithSettings(childId);

  // Optional: know if there is an ongoing to show a subtle status (no controls here)
  const { data: ongoingList } = useQuery({
    queryKey: ["sessions", "ongoing", childId],
    queryFn: async (): Promise<SleepSession[]> =>
      (await api.get("/sessions/ongoing", { params: { child_id: childId } })).data,
  });
  const ongoing = useMemo(() => (ongoingList ?? [])[0] ?? null, [ongoingList]);

  return (
    <section className="sessions-section">
      <div className="sessions-header">
        <h3>Recent sessions</h3>
        <span className="sessions-window-label">
          (Last 7 days)
        </span>
        {ongoing && (
          <span className="sessions-ongoing-badge">
            ongoing since {new Date(ongoing.start_at).toLocaleString()}
          </span>
        )}
      </div>

      {isLoading ? (
        <LoadingSkeleton count={3} />
      ) : error ? (
        <p className="sessions-error">
          Couldn't load sessions: {String((error as any)?.message ?? error)}
        </p>
      ) : (sessions ?? []).length === 0 ? (
        <EmptyState
          icon="😴"
          title="No recent sessions"
          message="Start tracking your baby's sleep by tapping the green button above"
        />
      ) : (
        <ul className="sessions-list">
          {(sessions ?? []).map((s) => {
            const ended = Boolean(s.end_at);
            const durationMin =
              ended && s.end_at
                ? Math.round((+new Date(s.end_at) - +new Date(s.start_at)) / 60000)
                : !ended
                ? Math.round((nowMs - +new Date(s.start_at)) / 60000)
                : null;
            const emoji = moodEmoji(s.mood ?? undefined);

            return (
              <li key={s.id} className="sessions-list-item">
                <div className="session-card">
                  <div className="session-card-header">
                    <span className="session-kind">{s.kind}</span>
                    <span className="session-time">
                      {formatSessionTime(s.start_at)}
                      {s.end_at && ` → ${formatSessionTime(s.end_at)}`}
                    </span>
                  </div>
                  <div className="session-card-details">
                    {typeof durationMin === "number" && (
                      <span className="session-duration">
                        ⏱️ {formatDuration(durationMin)}
                        {!ended && " (ongoing)"}
                      </span>
                    )}
                    {s.mood && (
                      <span className="session-mood">
                        {emoji ? `${emoji} ${s.mood}` : s.mood}
                      </span>
                    )}
                    {s.note && <span className="session-note">💭 {s.note}</span>}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
