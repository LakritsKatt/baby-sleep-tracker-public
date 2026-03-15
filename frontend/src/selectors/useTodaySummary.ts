// src/selectors/useTodaySummary.ts
import { useEffect, useMemo, useState } from "react";
import { useActiveSession, useSessions } from "../queries/sessions";

// --- types (adjust if your schema differs) ---
export type Mood = "calm" | "upset" | "overtired";
export type SleepKind = "night" | "nap";

export interface Session {
  id: number;
  child_id: number;
  kind: SleepKind;
  start_at: string; // ISO
  end_at: string | null; // ISO or null when ongoing
  mood?: Mood | null;
  note?: string | null;
}

// --- small time utilities (local-day aware) ---
function startOfLocalDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}
function endOfLocalDay(d: Date) {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}
// overlap (ms) between [aStart,aEnd] and [bStart,bEnd]
function overlapMs(aStart: number, aEnd: number, bStart: number, bEnd: number) {
  const start = Math.max(aStart, bStart);
  const end = Math.min(aEnd, bEnd);
  return Math.max(0, end - start);
}

function formatHmFromMs(ms: number) {
  const totalM = Math.floor(ms / 60000);
  const h = Math.floor(totalM / 60);
  const m = totalM % 60;
  if (h <= 0) return `${m}m`;
  return `${h}h ${m}m`;
}
function formatTimeHHMM(localIso: string) {
  const d = new Date(localIso);
  return new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" }).format(d);
}

export function useTodaySummary(childId: number) {
  // bring sessions from cache
  const { data: sessions = [], isLoading } = useSessions(childId);
  const { data: active } = useActiveSession(childId);

  // tick every minute to keep ongoing-session minutes moving without re-fetch
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setTick((t) => t + 1), 60_000);
    return () => clearInterval(id);
  }, [active]);

  const now = useMemo(() => new Date(), [tick, sessions.length]); // updates when active ticks or sessions change
  const dayStart = startOfLocalDay(now).getTime();
  const dayEnd = endOfLocalDay(now).getTime();

  const result = useMemo(() => {
    if (!sessions || sessions.length === 0) {
      return {
        totalSleepMs: 0,
        napsCount: 0,
        lastEndAt: null as string | null,
        latestMood: null as Mood | null, // ✅ allow null
      };
    }

    // sort by start for deterministic scans
    const sorted = [...sessions].sort((a, b) => a.start_at.localeCompare(b.start_at));

    // total sleep today: sum overlap with [dayStart, dayEnd]
    let totalMs = 0;
    for (const s of sorted) {
      const sStart = new Date(s.start_at).getTime();
      const sEnd = s.end_at ? new Date(s.end_at).getTime() : now.getTime(); // ongoing counts up to now
      const ms = overlapMs(sStart, sEnd, dayStart, dayEnd);
      totalMs += ms;
    }

    // naps count today: count naps whose *start* is today
    const napsCount = sorted.filter((s) => {
      if (s.kind !== "nap") return false;
      const d = new Date(s.start_at);
      return d.getTime() >= dayStart && d.getTime() <= dayEnd;
    }).length;

    // last finished session end (most recent end_at)
    const finished = sorted.filter((s) => !!s.end_at);
    const lastFinished = finished.length
      ? finished.reduce((a, b) => (a.end_at! > b.end_at! ? a : b))
      : null;
    const lastEndAt = lastFinished?.end_at ?? null;

    // latest mood: scan from newest to oldest for first with mood
    // ✅ simplify: treat only non-null moods as valid; no string "null"/"undefined" checks needed
    const latestMood: Mood | null =
      [...sorted].reverse().find((s) => s.mood != null)?.mood as Mood ?? null;

    return {
      totalSleepMs: totalMs,
      napsCount,
      lastEndAt,
      latestMood,
    };
  }, [sessions, now, dayStart, dayEnd]);

  return {
    isLoading,
    totalSleepMs: result.totalSleepMs,
    totalSleepLabel: formatHmFromMs(result.totalSleepMs),
    napsCount: result.napsCount,
    lastEndAt: result.lastEndAt,
    lastEndAtLabel: result.lastEndAt ? formatTimeHHMM(result.lastEndAt) : "—",
    latestMood: result.latestMood, // ✅ now typed as Mood | null
    hasActive: !!active,
  };
}
