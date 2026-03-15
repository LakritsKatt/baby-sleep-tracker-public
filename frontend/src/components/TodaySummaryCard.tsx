// src/components/TodaySummaryCard.tsx
import { useCurrentChild } from "../state/currentChild";
import { useTodaySummary, type Mood } from "../selectors/useTodaySummary";
import "./TodaySummaryCard.css";

type Props = { className?: string };

export default function TodaySummaryCard({ className }: Props) {
  const { child } = useCurrentChild();
  if (!child) return null;

  const {
    isLoading,
    totalSleepLabel,
    napsCount,
    lastEndAtLabel,
    latestMood,
    hasActive,
  } = useTodaySummary(child.id);

  return (
    <div className={`today-summary ${className || ""}`} aria-busy={isLoading ? "true" : "false"} aria-live="polite">
      <StatCard
        icon="💤"
        label="Today's Sleep"
        value={isLoading ? "…" : totalSleepLabel}
        badge={hasActive ? "•" : undefined}
      />
      <StatCard icon="🌙" label="Naps" value={isLoading ? "…" : String(napsCount)} />
      <StatCard icon="⏰" label="Last Sleep End" value={isLoading ? "…" : lastEndAtLabel} />
      <StatCard icon={getMoodIcon(latestMood)} label="Latest Mood" value={isLoading ? "…" : prettyMood(latestMood)} />
    </div>
  );
}

function StatCard({ icon, label, value, badge }: { icon: string; label: string; value: string; badge?: string }) {
  return (
    <div className="stat-card">
      <div className="stat-icon">{icon}</div>
      <div className="stat-content">
        <div className="stat-value">
          {value}
          {badge && <span className="stat-badge">{badge}</span>}
        </div>
        <div className="stat-label">{label}</div>
      </div>
    </div>
  );
}

function getMoodIcon(mood: Mood | null): string {
  if (!mood) return "😐";
  const map: Record<Mood, string> = {
    calm: "😌",
    upset: "😭",
    overtired: "🥱",
  };
  return map[mood] ?? "😐";
}

function prettyMood(m: Mood | null): string {
  if (!m) return "—";
  const map: Record<Mood, string> = {
    calm: "Calm",
    upset: "Upset",
    overtired: "Overtired",
  };
  return map[m] ?? m;
}
