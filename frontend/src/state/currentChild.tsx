// src/state/currentChild.tsx  ← CHANGED / or NEW if you didn’t have it
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { get } from "../lib/api"; // assumes get<T>(url)
type Child = { id: number; name: string; emoji?: string };

type Ctx = {
  child: Child | null;
  children: Child[];
  setChildId: (id: number) => void;
  next: () => void;        // NEW
  prev: () => void;        // NEW
};

const CurrentChildContext = createContext<Ctx | undefined>(undefined);
const STORAGE_KEY = "bst.activeChildId";

export function CurrentChildProvider({ children: node }: { children: React.ReactNode }) {
  const { data = [], isSuccess } = useQuery<Child[]>({
    queryKey: ["children"],
    queryFn: () => get<Child[]>("/children"),
    staleTime: 60_000,
  });

  const [activeId, setActiveId] = useState<number | null>(null);

  // Restore last active child from storage once we have children
  useEffect(() => {
    if (!isSuccess || data.length === 0) return;
    const stored = localStorage.getItem(STORAGE_KEY);
    const fallback = data[0].id;
    const initial = stored ? Number(stored) : fallback;
    setActiveId(data.some(c => c.id === initial) ? initial : fallback);
  }, [isSuccess, data]);

  const setChildId = (id: number) => {
    setActiveId(id);
    localStorage.setItem(STORAGE_KEY, String(id));
  };

  const child = useMemo(
    () => (activeId == null ? null : data.find(c => c.id === activeId) ?? null),
    [activeId, data]
  );

  // NEW: next/prev helpers (wrap-around)
  const next = () => {
    if (data.length === 0 || activeId == null) return;
    const i = data.findIndex(c => c.id === activeId);
    const n = data[(i + 1) % data.length];
    setChildId(n.id);
  };
  const prev = () => {
    if (data.length === 0 || activeId == null) return;
    const i = data.findIndex(c => c.id === activeId);
    const p = data[(i - 1 + data.length) % data.length];
    setChildId(p.id);
  };

  const value: Ctx = { child, children: data, setChildId, next, prev };
  return <CurrentChildContext.Provider value={value}>{node}</CurrentChildContext.Provider>;
}

export function useCurrentChild() {
  const ctx = useContext(CurrentChildContext);
  if (!ctx) throw new Error("useCurrentChild must be used within CurrentChildProvider");
  return ctx;
}
