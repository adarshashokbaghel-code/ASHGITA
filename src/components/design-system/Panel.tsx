import { cn } from "@/lib/utils";

interface PanelProps {
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  noPadding?: boolean;
}

export function Panel({
  title,
  subtitle,
  action,
  children,
  className,
  noPadding,
}: PanelProps) {
  return (
    <div className={cn("panel", className)}>
      {(title || action) && (
        <div className="panel-header">
          <div>
            {title && <h3 className="text-sm font-semibold">{title}</h3>}
            {subtitle && (
              <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>
            )}
          </div>
          {action}
        </div>
      )}
      <div className={noPadding ? "" : "panel-body"}>{children}</div>
    </div>
  );
}

interface StatBlockProps {
  label: string;
  value: string;
  hint?: string;
  accent?: boolean;
}

export function StatBlock({ label, value, hint, accent }: StatBlockProps) {
  return (
    <div className="border border-border bg-card px-4 py-3">
      <p className="data-label">{label}</p>
      <p className={cn("data-value mt-1", accent && "text-accent")}>{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

interface SectionLabelProps {
  children: React.ReactNode;
  pulse?: boolean;
  className?: string;
}

export function SectionLabel({
  children,
  pulse = false,
  className,
}: SectionLabelProps) {
  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 rounded-md border border-accent/25 bg-accent/[0.04] px-3 py-1",
        className
      )}
    >
      <span
        className={cn("h-1.5 w-1.5 bg-accent", pulse && "animate-pulse-dot")}
        aria-hidden="true"
      />
      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-accent">
        {children}
      </span>
    </div>
  );
}
