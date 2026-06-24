import { cn } from "@/lib/utils";

interface SectionLabelProps {
  children: React.ReactNode;
  pulse?: boolean;
  className?: string;
}

export function SectionLabel({
  children,
  pulse = true,
  className,
}: SectionLabelProps) {
  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 border border-accent/30 bg-accent/5 px-3 py-1.5",
        className
      )}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 bg-accent",
          pulse && "animate-pulse-dot"
        )}
        aria-hidden="true"
      />
      <span className="font-mono text-xs uppercase tracking-[0.15em] text-accent">
        {children}
      </span>
    </div>
  );
}
