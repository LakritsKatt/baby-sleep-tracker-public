// src/components/ChildSwitcher.tsx  ← NEW
import { useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useCurrentChild } from "../state/currentChild";
import "./ChildSwitcher.css";

export default function ChildSwitcher() {
  const { child, children, setChildId, next, prev } = useCurrentChild();
  const nav = useNavigate();
  const loc = useLocation();
  const qc = useQueryClient();
  const touchStartX = useRef<number | null>(null);

  // Keep URL in sync: /children/:id (adjust path to yours)
  useEffect(() => {
    if (!child) return;
    const target = `/children/${child.id}`;
    if (!loc.pathname.startsWith(target)) {
      nav(target, { replace: true });
    }
  }, [child?.id]); // eslint-disable-line

  // Prefetch next/prev child sessions for snappier UX
  useEffect(() => {
    if (!child || children.length < 2) return;
    const idx = children.findIndex(c => c.id === child.id);
    const nextChild = children[(idx + 1) % children.length];
    const prevChild = children[(idx - 1 + children.length) % children.length];

    // Get current settings to use the correct hours value
    const settings = qc.getQueryData<{session_window_hours: number}>(["settings"]);
    const hours = settings?.session_window_hours ?? 48;

    // Use matching query keys from useRecentSessionsWithSettings
    qc.prefetchQuery({
      queryKey: ["recentSessions", nextChild.id, hours],
      queryFn: () =>
        fetch(`/api/children/${nextChild.id}/sessions?hours=${hours}`).then(r => r.json()),
      staleTime: 30_000,
    });
    qc.prefetchQuery({
      queryKey: ["recentSessions", prevChild.id, hours],
      queryFn: () =>
        fetch(`/api/children/${prevChild.id}/sessions?hours=${hours}`).then(r => r.json()),
      staleTime: 30_000,
    });
  }, [child?.id, children, qc]);

  if (!child || children.length === 0) return null;

  const onTouchStart: React.TouchEventHandler<HTMLDivElement> = (e) => {
    touchStartX.current = e.changedTouches[0].clientX;
  };
  const onTouchEnd: React.TouchEventHandler<HTMLDivElement> = (e) => {
    if (touchStartX.current == null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    const SWIPE_THRESHOLD = 40; // px
    if (Math.abs(dx) < SWIPE_THRESHOLD) return;
    if (dx < 0) next(); else prev(); // swipe left => next
  };

  return (
    <div
      className="child-switcher"
      role="tablist"
      aria-label="Select child"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {children.map(c => {
        const isActive = c.id === child.id;
        const label = c.emoji ? `${c.emoji} ${c.name}` : c.name;
        return (
          <button
            key={c.id}
            role="tab"
            aria-selected={isActive}
            className={`chip ${isActive ? "chip--active" : ""}`}
            onClick={() => setChildId(c.id)}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
