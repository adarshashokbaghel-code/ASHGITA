import { cn } from "@/lib/utils";

interface SectionDividerProps {
  title: string;
  subtitle?: string;
  className?: string;
}

export function SectionDivider({ title, subtitle, className }: SectionDividerProps) {
  return (
    <div className={cn("flex flex-col items-center text-center", className)}>
      <div className="mb-4 h-px w-24 bg-primary/60" aria-hidden="true" />
      <h2 className="font-[family-name:var(--font-display)] text-3xl uppercase tracking-widest text-primary md:text-4xl">
        {title}
      </h2>
      {subtitle && (
        <p className="mt-3 max-w-2xl text-lg text-muted-foreground leading-relaxed">
          {subtitle}
        </p>
      )}
      <div className="mt-4 h-px w-24 bg-primary/60" aria-hidden="true" />
    </div>
  );
}
