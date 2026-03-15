// src/queries/sessions.ts
import { useQuery } from "@tanstack/react-query";
import { get } from "../lib/api";
import type { SleepSession } from "../types";

// shape of a session — match your backend schema
export interface Session {
  id: number;
  child_id: number;
  kind: "nap" | "night";
  start_at: string;   // ISO string
  end_at: string | null;
  mood?: string | null;
  note?: string | null;
}

// fetcher for all sessions of a child
async function fetchSessions(childId: number): Promise<Session[]> {
  return get(`/sessions?child_id=${childId}`);
}

// hook
export function useSessions(childId: number) {
  return useQuery<Session[]>({
    queryKey: ["sessions", childId],
    queryFn: () => fetchSessions(childId),
  });
}

export const useActiveSession = (childId?: number) =>
  useQuery({
    queryKey: ["activeSession", childId],
    enabled: !!childId,
    staleTime: 10_000,
    queryFn: async (): Promise<SleepSession | null> => {
      if (!childId) return null;
      const rows = await get<SleepSession[]>(`/children/${childId}/sessions?active=1`);
      return rows[0] ?? null;
    },
  });

// Settings hook
export const useSettings = () =>
  useQuery({
    queryKey: ["settings"],
    staleTime: 300_000, // 5 minutes
    queryFn: async () => {
      return await get<{ id: number; night_start: string; night_end: string; session_window_hours: number }>("/settings");
    },
  });

// New hook for recent sessions (limited to last N hours)
export const useRecentSessions = (childId?: number, hours: number = 48) =>
  useQuery({
    queryKey: ["recentSessions", childId, hours],
    enabled: !!childId,
    staleTime: 60_000, // 1 minute
    queryFn: async (): Promise<SleepSession[]> => {
      if (!childId) return [];
      return await get<SleepSession[]>(`/children/${childId}/sessions?hours=${hours}`);
    },
  });

// Hook that uses user's preferred session window
export const useRecentSessionsWithSettings = (childId?: number) => {
  const { data: settings } = useSettings();
  const hours = settings?.session_window_hours ?? 48;
  
  return useQuery({
    queryKey: ["recentSessions", childId, hours],
    enabled: !!childId,
    staleTime: 60_000, // 1 minute
    queryFn: async (): Promise<SleepSession[]> => {
      if (!childId) return [];
      return await get<SleepSession[]>(`/children/${childId}/sessions?hours=${hours}`);
    },
  });
};

// Hook for last 7 days sessions (fixed 168-hour window)
export const useLast7DaysSessions = (childId?: number) => {
  const hours = 7 * 24; // 168 hours = 7 days
  
  return useQuery({
    queryKey: ["last7DaysSessions", childId],
    enabled: !!childId,
    staleTime: 60_000, // 1 minute
    queryFn: async (): Promise<SleepSession[]> => {
      if (!childId) return [];
      return await get<SleepSession[]>(`/children/${childId}/sessions?hours=${hours}`);
    },
  });
};
