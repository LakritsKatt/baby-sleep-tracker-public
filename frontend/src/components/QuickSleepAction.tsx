// src/components/QuickSleepAction.tsx
import { useEffect, useRef } from "react";                    // ✅ ADDED
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { startSleep, stopSleep, reopenSession } from "../lib/api";
import { useActiveSession } from "../queries/sessions";
import { useCurrentChild } from "../state/currentChild";
// last-action store drives the UndoToast
import { useLastAction } from "../state/lastAction";
import { useSyncing } from "../state/sync";                   // ✅ ADDED
import { vibrate, HapticPatterns } from "../lib/haptics";     // ✅ ADDED
import "./QuickSleepAction.css";

export default function QuickSleepAction() {
  const { child } = useCurrentChild();
  if (!child) return null;
  const childId = child.id;

  const qc = useQueryClient();
  const { data: active } = useActiveSession(childId);
  const { setLastAction } = useLastAction();

  // ✅ ADDED: After the offline queue drains (syncing: true -> false), pull fresh truth
  const { syncing } = useSyncing();
  const wasSyncing = useRef(syncing);
  useEffect(() => {
    if (wasSyncing.current && !syncing) {
      // queue finished → invalidate to reconcile with server
      qc.invalidateQueries({ queryKey: ["activeSession", childId] });
      qc.invalidateQueries({ queryKey: ["sessions", childId] });
      qc.invalidateQueries({ queryKey: ["recentSessions", childId] });
    }
    wasSyncing.current = syncing;
  }, [syncing, qc, childId]);

  const startMut = useMutation({
    mutationFn: () => startSleep(childId),
    onMutate: async () => {
      await qc.cancelQueries({ queryKey: ["activeSession", childId] });
      const prev = qc.getQueryData(["activeSession", childId]);

      // ✅ Optimistic placeholder for active session
      qc.setQueryData(["activeSession", childId], {
        id: -1,
        child_id: childId,
        kind: "nap",
        start_at: new Date().toISOString(),
        end_at: null,
      });

      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(["activeSession", childId], ctx.prev);
    },
    // ✅ IMPORTANT: Do NOT invalidate here; the queue may not have applied yet.
    onSuccess: () => {
      // Show undo immediately (ok that mutation resolves fast; undo goes through queue too)
      setLastAction({
        message: "Sleep started. Undo?",
        undo: async () => {
          await stopSleep(childId);
          // No immediate invalidation; the sync-complete effect will reconcile.
        },
      });
    },
  });

  const stopMut = useMutation({
    mutationFn: () => stopSleep(childId),
    onMutate: async () => {
      await qc.cancelQueries({ queryKey: ["activeSession", childId] });
      await qc.cancelQueries({ queryKey: ["sessions", childId] });

      // Capture current active + session list
      const prevActive = qc.getQueryData<any>(["activeSession", childId]);
      const prevList = (qc.getQueryData<any[]>(["sessions", childId]) ?? []).slice();

      // ✅ Optimistic: clear active, and push a finished row into the list so the UI updates immediately
      qc.setQueryData(["activeSession", childId], null);

      if (prevActive?.id && prevActive.end_at === null) {
        const finished = { ...prevActive, end_at: new Date().toISOString() };
        qc.setQueryData(["sessions", childId], [finished, ...prevList]);
      }

      // ✅ Publish Undo using reopenSession(prevActive.id)
      if (prevActive?.id && prevActive.end_at === null) {
        setLastAction({
          message: "Sleep stopped. Undo?",
          undo: async () => {
            await reopenSession(prevActive.id); // restores end_at = null on that session
            // Reconciliation happens via the sync-complete effect.
          },
        });
      } else {
        setLastAction({
          message: "Sleep stopped.",
          undo: async () => {
            await startSleep(childId);
          },
        });
      }

      return { prevActive, prevList };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prevActive) qc.setQueryData(["activeSession", childId], ctx.prevActive);
      if (ctx?.prevList) qc.setQueryData(["sessions", childId], ctx.prevList);
    },
    // ✅ No onSettled invalidations; we wait for queue to finish, then reconcile (effect above).
  });

  const isActive = !!active && active.end_at === null;
  const label = isActive ? "Stop sleep" : "Start sleep";

  const handleToggle = () => {
    // Haptic feedback for tactile confirmation
    vibrate(isActive ? HapticPatterns.success : HapticPatterns.medium);
    
    if (isActive) {
      stopMut.mutate();
    } else {
      startMut.mutate();
    }
  };

  return (
    <button
      aria-label={label}
      onClick={handleToggle}
      className={`sleep-action-button ${isActive ? "sleep-action-button--active" : ""}`}
      data-testid="quick-sleep-action"
    >
      <span className="sleep-action-icon">{isActive ? "⏸" : "▶"}</span>
      <span className="sleep-action-text">{isActive ? "Stop Sleep" : "Start Sleep"}</span>
    </button>
  );
}
