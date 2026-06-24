import { cn } from "@/lib/utils";
import { ReactNode } from "react";

interface SunburstBackgroundProps {
  children: ReactNode;
  className?: string;
}

export function SunburstBackground({ children, className }: SunburstBackgroundProps) {
  return (
    <div className={cn("relative overflow-hidden", className)}>
      <div
        className="pointer-events-none absolute inset-0 sunburst-bg"
        aria-hidden="true"
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}
