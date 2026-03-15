// src/components/UndoToast.tsx
import { useEffect, useRef, useState } from "react";            // CHANGED
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLastAction } from "../state/lastAction";

export default function UndoToast() {
  const { lastAction, clearLastAction } = useLastAction();
  const qc = useQueryClient();
  const timerRef = useRef<number | null>(null);
  const [show, setShow] = useState(false);                      // ADDED

  // Auto-hide after 6s
  useEffect(() => {
    if (!lastAction) {
      setShow(false);                                           // ADDED
      return;
    }
    // brief microtask to allow mount -> animate
    const tShow = window.setTimeout(() => setShow(true), 0);    // ADDED
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => clearLastAction(), 4000);
    return () => {
      window.clearTimeout(tShow);                               // ADDED
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [lastAction, clearLastAction]);

  const undoMut = useMutation({
    mutationFn: async () => {
      if (lastAction?.undo) await lastAction.undo();
    },
    onSuccess: async () => {
      await qc.invalidateQueries();
      clearLastAction();
    },
    onError: (err) => {
      console.error("Undo failed:", err);
      clearLastAction();
    },
  });

  if (!lastAction) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed left-4 right-4 bottom-6 z-[9999] rounded-lg shadow-lg p-3 bg-white border
                  transition-opacity duration-200
                  motion-reduce:transition-none
                  ${show ? "opacity-100" : "opacity-0"}`}       /* CHANGED */
    >
      <div className="flex items-center justify-between gap-3">
        <span>{lastAction.message}</span>
        <button
          onClick={() => undoMut.mutate()}
          disabled={undoMut.isPending}
          className={`underline font-medium ${undoMut.isPending ? "opacity-50 cursor-wait" : ""}`}
          aria-label="Undo last action"
        >
          {undoMut.isPending ? "Undoing…" : "Undo"}
        </button>
      </div>
    </div>
  );
}
