// src/components/LoadingSkeleton.tsx
import "./LoadingSkeleton.css";

interface LoadingSkeletonProps {
  count?: number;
  variant?: "small" | "medium" | "large";
}

export default function LoadingSkeleton({ count = 3, variant = "medium" }: LoadingSkeletonProps) {
  const className = variant === "small" 
    ? "skeleton-card skeleton-card--small"
    : variant === "large"
    ? "skeleton-card skeleton-card--large"
    : "skeleton-card";

  return (
    <div className="loading-skeleton" role="status" aria-label="Loading">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className={className} />
      ))}
    </div>
  );
}
