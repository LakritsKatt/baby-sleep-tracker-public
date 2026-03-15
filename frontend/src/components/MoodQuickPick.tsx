import type { Mood } from "../types";
import "./MoodQuickPick.css";

type Props = {
  value?: Mood | null;
  onChange: (mood: Mood) => void;
  disabled?: boolean;
  size?: "sm" | "md" | "lg";
  "data-testid"?: string;
};

const MOODS: Array<{ key: Mood; emoji: string; label: string }> = [
  { key: "calm",      emoji: "😌", label: "Calm" },
  { key: "upset",     emoji: "😭", label: "Upset" },
  { key: "overtired", emoji: "🥱", label: "Overtired" },
];

export function MoodQuickPick({
  value,
  onChange,
  disabled = false,
  size = "md",
  "data-testid": testId,
}: Props) {
  const sizeClass = size === "sm" ? "mood-button--sm" : size === "lg" ? "mood-button--lg" : "mood-button--md";

  return (
    <div
      role="radiogroup"
      aria-label="Select mood"
      className="mood-picker"
      data-testid={testId}
    >
      {MOODS.map((m) => {
        const selected = value === m.key;
        return (
          <button
            key={m.key}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={m.label}
            disabled={disabled}
            onClick={() => onChange(m.key)}
            className={`mood-button ${sizeClass} ${selected ? "mood-button--selected" : ""}`}
            title={m.label}
            data-testid={`mood-${m.key}`}
          >
            <span aria-hidden="true">{m.emoji}</span>
          </button>
        );
      })}
    </div>
  );
}

export default MoodQuickPick;
