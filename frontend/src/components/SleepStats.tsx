// src/components/SleepStats.tsx
import { formatDuration } from "../lib/dates";
import type { SleepSession } from "../types";
import "./SleepStats.css";

interface SleepStatsProps {
  sessions: SleepSession[];
}

export default function SleepStats({ sessions }: SleepStatsProps) {
  // Only completed sessions (with end_at)
  const completedSessions = sessions.filter((s) => s.end_at !== null);

  if (completedSessions.length === 0) {
    return null; // Don't show stats if no completed sessions
  }

  // Calculate total sleep time in minutes
  const totalMinutes = completedSessions.reduce((acc, session) => {
    if (!session.end_at) return acc;
    const durationMs = new Date(session.end_at).getTime() - new Date(session.start_at).getTime();
    return acc + durationMs / (1000 * 60);
  }, 0);

  // Calculate average
  const avgMinutes = Math.round(totalMinutes / completedSessions.length);

  // Find longest session
  const longestMinutes = completedSessions.reduce((max, session) => {
    if (!session.end_at) return max;
    const durationMs = new Date(session.end_at).getTime() - new Date(session.start_at).getTime();
    const minutes = durationMs / (1000 * 60);
    return Math.max(max, minutes);
  }, 0);

  return (
    <div className="sleep-stats">
      <div className="stat-card">
        <div className="stat-icon">💤</div>
        <div className="stat-content">
          <div className="stat-value">{formatDuration(Math.round(totalMinutes))}</div>
          <div className="stat-label">Total Sleep</div>
        </div>
      </div>

      <div className="stat-card">
        <div className="stat-icon">📊</div>
        <div className="stat-content">
          <div className="stat-value">{formatDuration(avgMinutes)}</div>
          <div className="stat-label">Average</div>
        </div>
      </div>

      <div className="stat-card">
        <div className="stat-icon">🏆</div>
        <div className="stat-content">
          <div className="stat-value">{formatDuration(Math.round(longestMinutes))}</div>
          <div className="stat-label">Longest</div>
        </div>
      </div>

      <div className="stat-card">
        <div className="stat-icon">🔢</div>
        <div className="stat-content">
          <div className="stat-value">{completedSessions.length}</div>
          <div className="stat-label">Sessions</div>
        </div>
      </div>
    </div>
  );
}
