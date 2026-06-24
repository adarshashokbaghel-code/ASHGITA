import { cn } from "@/lib/utils";
import { ReactNode } from "react";

interface CrosshatchOverlayProps {
  children: ReactNode;
  className?: string;
}

export function CrosshatchOverlay({ children, className }: CrosshatchOverlayProps) {
  return (
    <div className={cn("relative", className)}>
      {children}
    </div>
  );
}
