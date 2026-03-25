import { AlertLevel } from "@/types/buoy";
import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  level: AlertLevel;
  size?: "sm" | "md" | "lg";
  pulse?: boolean;
}

const statusConfig = {
  SAFE: {
    bg: "bg-status-safe/20",
    text: "text-status-safe",
    border: "border-status-safe/50",
    glow: "shadow-glow-safe",
  },
  WARNING: {
    bg: "bg-status-warning/20",
    text: "text-status-warning",
    border: "border-status-warning/50",
    glow: "shadow-glow-warning",
  },
  VIOLATION: {
    bg: "bg-status-violation/20",
    text: "text-status-violation",
    border: "border-status-violation/50",
    glow: "shadow-glow-violation",
  },
};

const sizeConfig = {
  sm: "px-2 py-0.5 text-xs",
  md: "px-3 py-1 text-sm",
  lg: "px-4 py-1.5 text-base",
};

export const StatusBadge = ({ level, size = "md", pulse = false }: StatusBadgeProps) => {
  const config = statusConfig[level];
  
  return (
    <span
      className={cn(
        "inline-flex items-center font-semibold rounded-full border",
        config.bg,
        config.text,
        config.border,
        sizeConfig[size],
        pulse && "animate-pulse-ring"
      )}
    >
      <span
        className={cn(
          "w-1.5 h-1.5 rounded-full mr-1.5",
          level === "SAFE" && "bg-status-safe",
          level === "WARNING" && "bg-status-warning",
          level === "VIOLATION" && "bg-status-violation"
        )}
      />
      {level}
    </span>
  );
};
