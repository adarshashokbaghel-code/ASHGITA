import { cn } from "@/lib/utils";
import { ReactNode } from "react";

interface DiamondFrameProps {
  children: ReactNode;
  className?: string;
  size?: "sm" | "md" | "lg";
}

const sizeClasses = {
  sm: "h-10 w-10",
  md: "h-14 w-14",
  lg: "h-20 w-20",
};

export function DiamondFrame({
  children,
  className,
  size = "md",
}: DiamondFrameProps) {
  return (
    <div
      className={cn(
        "flex items-center justify-center rotate-45 border border-primary/60 bg-charcoal transition-all duration-300 hover:border-primary gold-glow",
        sizeClasses[size],
        className
      )}
    >
      <div className="-rotate-45">{children}</div>
    </div>
  );
}
