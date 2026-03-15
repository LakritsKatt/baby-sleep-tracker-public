// src/components/LiveRegion.tsx
import { useEffect, useRef } from "react";

interface LiveRegionProps {
  message: string;
  politeness?: "polite" | "assertive";
  clearAfter?: number; // ms to clear message after announcing
}

/**
 * Announces messages to screen readers without visible UI
 * Useful for status updates like "Sleep session started"
 */
export default function LiveRegion({ 
  message, 
  politeness = "polite",
  clearAfter = 3000 
}: LiveRegionProps) {
  const timeoutRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (message && clearAfter) {
      timeoutRef.current = window.setTimeout(() => {
        // Message will be cleared by parent component re-render
      }, clearAfter);
    }

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [message, clearAfter]);

  if (!message) return null;

  return (
    <div 
      role="status" 
      aria-live={politeness}
      aria-atomic="true"
      className="sr-only"
    >
      {message}
    </div>
  );
}
