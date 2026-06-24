import { cn } from "@/lib/utils";

interface InvertedSectionProps {
  children: React.ReactNode;
  className?: string;
}

export function InvertedSection({ children, className }: InvertedSectionProps) {
  return (
    <section
      className={cn(
        "relative overflow-hidden bg-foreground text-background",
        className
      )}
    >
      <div className="pointer-events-none absolute inset-0 dot-pattern opacity-[0.03]" aria-hidden="true" />
      <div className="pointer-events-none absolute -top-32 -right-32 h-96 w-96 rounded-full bg-accent/10 blur-[150px]" aria-hidden="true" />
      <div className="relative z-10">{children}</div>
    </section>
  );
}
