import { cn } from "@/lib/utils";
import { ReactNode } from "react";

interface SteppedCardProps {
  children: ReactNode;
  className?: string;
  hoverable?: boolean;
}

export function SteppedCard({
  children,
  className,
  hoverable = true,
}: SteppedCardProps) {
  return (
    <div
      className={cn(
        "group relative bg-card p-8 transition-all duration-500",
        "border border-primary/30",
        hoverable && "hover:-translate-y-2 hover:border-primary gold-glow-hover",
        className
      )}
    >
      {/* Corner embellishments */}
      <span
        aria-hidden="true"
        className="absolute top-2 left-2 h-4 w-4 border-t-2 border-l-2 border-primary/50 transition-opacity duration-500 group-hover:border-primary group-hover:opacity-100"
      />
      <span
        aria-hidden="true"
        className="absolute right-2 bottom-2 h-4 w-4 border-r-2 border-b-2 border-primary/50 transition-opacity duration-500 group-hover:border-primary group-hover:opacity-100"
      />
      {children}
    </div>
  );
}
