// src/pages/ChildSessionsPage.tsx
import { useParams, Link, useSearchParams } from "react-router-dom";
import { useEffect } from "react";                                // CHANGED
import { Header } from "../components/Header";
import { SleepSessions } from "../components/SleepSessions";
import QuickLogPanel from "../components/QuickLogPanel";
import TodaySummaryCard from "../components/TodaySummaryCard";
import SleepStats from "../components/SleepStats";
import ChildSwitcher from "../components/ChildSwitcher";
import { useCurrentChild } from "../state/currentChild";          // CHANGED
import { useLast7DaysSessions } from "../queries/sessions";
import "./Pages.css";

// Helper component to fetch and display stats for last 7 days
function Last7DaysStats({ childId }: { childId: number }) {
  const { data: sessions = [] } = useLast7DaysSessions(childId);
  return <SleepStats sessions={sessions} />;
}

export default function ChildSessionsPage() {
  const { id } = useParams();                                     // CHANGED (optional deep-link)
  const { child, setChildId } = useCurrentChild();                // CHANGED: use context as single source

  // --- OPTIONAL: Respect /children/:id on first load, then context owns it ---
  useEffect(() => {
    const numeric = Number(id);
    if (Number.isFinite(numeric)) setChildId(numeric);            // CHANGED (one-time seed)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // run once to seed from URL, after that ChildSwitcher keeps URL in sync

  // --- View toggle (Today | Last 7 days) via URL param (?view=today|week) ---
  const [params, setParams] = useSearchParams();
  const currentView = params.get("view") === "week" ? "week" : "today";
  const setView = (v: "today" | "week") => {
    const next = new URLSearchParams(params);
    next.set("view", v);
    setParams(next, { replace: true });
  };

  // Guard: if we don't yet have a child, show a soft placeholder
  if (!child) {
    return (
      <div className="page-container">
        <Header
          title="Log sleep"
          backLink="/children"
          right={
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <Link to="/sessions/new">Add manually</Link>
              <Link to="/settings" aria-label="Settings">⚙️</Link>
            </div>
          }
        />
        <p className="loading-message">Loading child…</p>
      </div>
    );
  }

  return (
    <div className="page-container">
      <Header
        title="Log sleep"
        backLink="/children"
        right={
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <Link to="/sessions/new">Add manually</Link>
            <Link to="/settings" aria-label="Settings">⚙️</Link>
          </div>
        }
      />

      {/* 1-tap or swipe child switching; also keeps URL in sync */}
      <ChildSwitcher />

      {/* Segmented control: Today | Last 7 days (one view at a time) */}
      <div className="view-tabs" role="tablist" aria-label="View">
        <button
          role="tab"
          aria-selected={currentView === "today"}
          onClick={() => setView("today")}
          className={`view-tab ${currentView === "today" ? "active" : ""}`}
        >
          Today
        </button>
        <button
          role="tab"
          aria-selected={currentView === "week"}
          onClick={() => setView("week")}
          className={`view-tab ${currentView === "week" ? "active" : ""}`}
        >
          Last 7 days
        </button>
      </div>

      {currentView === "today" ? (
        <>
          {/* Today summary at-a-glance */}
          <TodaySummaryCard />
          {/* Quick, mobile-first logging surface: Start/Stop + mood + note */}
          <QuickLogPanel />
        </>
      ) : (
        <>
          {/* Statistics overview for last 7 days */}
          <Last7DaysStats childId={child.id} />
          {/* Recent sessions for the active child from context */}
          <SleepSessions childId={child.id} />
          {/* Keep logging affordance here too */}
          <QuickLogPanel />
        </>
      )}
    </div>
  );
}
