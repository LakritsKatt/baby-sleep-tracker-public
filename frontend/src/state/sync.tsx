// NEW: src/state/sync.tsx
import { createContext, useContext, useEffect, useState } from "react";
import { subscribeSyncing, isSyncing, flush, getPendingCount } from "../lib/offlineQueue";

const SyncCtx = createContext<{ syncing: boolean; pending: number; flushNow: () => void }>({
  syncing: false,
  pending: 0,
  flushNow: () => {},
});

export function SyncProvider({ children }: { children: React.ReactNode }) {
  const [syncing, setSyncing] = useState(isSyncing());
  const [pending, setPending] = useState(getPendingCount());

  useEffect(() => {
    const unsubscribe = subscribeSyncing((s) => {
      setSyncing(s);
      setPending(getPendingCount());
    });
    return () => {
      unsubscribe();
    };
  }, []);

  return (
    <SyncCtx.Provider
      value={{
        syncing,
        pending,
        flushNow: () => flush(),
      }}
    >
      {children}
    </SyncCtx.Provider>
  );
}

export function useSyncing() {
  return useContext(SyncCtx);
}
