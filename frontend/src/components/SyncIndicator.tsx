// src/components/SyncIndicator.tsx
import { useEffect, useRef, useState } from "react";
import { useSyncing } from "../state/sync";

const APPEAR_DELAY_MS = 1000;   // wait this long before showing
const MIN_SHOW_MS = 600;        // once visible, keep it up at least this long

export default function SyncIndicator() {
  const { syncing, pending, flushNow } = useSyncing();

  // internal visibility state with debounce + min-show
  const [visible, setVisible] = useState(false);
  const showTimer = useRef<number | null>(null);
  const hideTimer = useRef<number | null>(null);
  const lastShownAt = useRef<number>(0);

  // derive whether we *want* to show (raw signal)
  const online = typeof navigator !== "undefined" ? navigator.onLine : true;
  const wantVisible = !online || syncing || pending > 0;

  useEffect(() => {
    // clear any timers
    const clear = (t: number | null) => {
      if (t) window.clearTimeout(t);
      return null;
    };
    showTimer.current = clear(showTimer.current);
    hideTimer.current = clear(hideTimer.current);

    if (wantVisible) {
      if (!visible) {
        // delay first appearance to avoid flicker on fast flushes
        showTimer.current = window.setTimeout(() => {
          setVisible(true);
          lastShownAt.current = Date.now();
        }, APPEAR_DELAY_MS);
      }
    } else {
      if (visible) {
        // enforce a minimum on-screen time to prevent blink
        const elapsed = Date.now() - lastShownAt.current;
        const remaining = Math.max(0, MIN_SHOW_MS - elapsed);
        hideTimer.current = window.setTimeout(() => {
          setVisible(false);
        }, remaining);
      }
    }

    return () => {
      if (showTimer.current) window.clearTimeout(showTimer.current);
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
    };
  }, [wantVisible, visible]);

  if (!visible) return null;

  // friendly text
  let label = "";
  if (!online) label = `Offline — Pending${pending > 0 ? ` (${pending})` : ""}`;
  else if (syncing) label = "Syncing…";
  else if (pending > 0) label = `Pending (${pending})`;
  else label = "Sync";

  return (
    <div
      style={{
        position: "fixed",
        bottom: 12,
        left: 12,
        padding: "6px 10px",
        borderRadius: 12,
        fontSize: 12,
        background: syncing ? "rgba(255, 255, 0, 0.15)" : "rgba(128, 128, 128, 0.15)",
        border: "1px solid rgba(150,150,150,0.4)",
        backdropFilter: "blur(3px)",
        transition: "opacity 150ms ease",
        cursor: "pointer",
      }}
      role="status"
      aria-live="polite"
      onClick={flushNow}
      title="Click to retry sync"
    >
      {label}
    </div>
  );
}
