import Link from "next/link";
import { cn } from "@/lib/utils";

const STAT_VARIANTS = {
  blue: {
    card: "border-blue-200/80 bg-gradient-to-br from-blue-50 to-white",
    icon: "bg-blue-500/15 text-blue-600",
    value: "text-blue-700",
  },
  violet: {
    card: "border-violet-200/80 bg-gradient-to-br from-violet-50 to-white",
    icon: "bg-violet-500/15 text-violet-600",
    value: "text-violet-700",
  },
  emerald: {
    card: "border-emerald-200/80 bg-gradient-to-br from-emerald-50 to-white",
    icon: "bg-emerald-500/15 text-emerald-600",
    value: "text-emerald-700",
  },
  amber: {
    card: "border-amber-200/80 bg-gradient-to-br from-amber-50 to-white",
    icon: "bg-amber-500/15 text-amber-600",
    value: "text-amber-700",
  },
  rose: {
    card: "border-rose-200/80 bg-gradient-to-br from-rose-50 to-white",
    icon: "bg-rose-500/15 text-rose-600",
    value: "text-rose-600",
  },
} as const;

export type StatVariant = keyof typeof STAT_VARIANTS;

export function PageHeader({
  eyebrow,
  title,
  description,
  action,
  className,
  banner,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
  banner?: boolean;
}) {
  if (banner) {
    return (
      <div
        className={cn(
          "relative overflow-hidden rounded-2xl border border-blue-200/60 bg-gradient-to-r from-[#eef3ff] via-white to-[#fff0f1] p-6 shadow-sm sm:p-8",
          className
        )}
      >
        <div
          className="pointer-events-none absolute -top-16 right-0 h-48 w-48 rounded-full bg-blue-400/10 blur-3xl"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -bottom-12 left-1/3 h-40 w-40 rounded-full bg-rose-400/10 blur-3xl"
          aria-hidden
        />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0 flex-1">
            {eyebrow && (
              <span className="inline-flex rounded-full bg-accent/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-accent">
                {eyebrow}
              </span>
            )}
            <h1 className="mt-3 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {title}
            </h1>
            {description && (
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                {description}
              </p>
            )}
          </div>
          {action && (
            <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
        className
      )}
    >
      <div className="min-w-0 flex-1">
        {eyebrow && (
          <span className="inline-flex rounded-full bg-accent/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-accent">
            {eyebrow}
          </span>
        )}
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-[1.75rem]">
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      {action && <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  trend,
  icon: Icon,
  className,
  variant = "blue",
}: {
  label: string;
  value: string | number;
  hint?: string;
  trend?: string;
  icon?: React.ComponentType<{ className?: string }>;
  className?: string;
  variant?: StatVariant;
}) {
  const v = STAT_VARIANTS[variant];
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border p-5 shadow-sm transition-shadow hover:shadow-md",
        v.card,
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          <p className={cn("mt-2 text-3xl font-bold tracking-tight tabular-nums", v.value)}>
            {value}
          </p>
          {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
          {trend && <p className="mt-2 text-xs font-medium text-accent">{trend}</p>}
        </div>
        {Icon && (
          <div
            className={cn(
              "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
              v.icon
            )}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}

export function WorkspaceCard({
  title,
  subtitle,
  action,
  children,
  className,
  noPadding,
  accent,
}: {
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
  noPadding?: boolean;
  accent?: "blue" | "violet" | "neutral";
}) {
  const headerBg = {
    blue: "bg-gradient-to-r from-blue-50/80 to-white border-blue-100/80",
    violet: "bg-gradient-to-r from-violet-50/80 to-white border-violet-100/80",
    neutral: "bg-slate-50/80 border-border/80",
  }[accent ?? "neutral"];

  return (
    <div
      className={cn(
        "overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm",
        className
      )}
    >
      {(title || action) && (
        <div
          className={cn(
            "flex flex-wrap items-start justify-between gap-4 border-b px-5 py-4 sm:px-6",
            headerBg
          )}
        >
          <div className="min-w-0">
            {title && <h2 className="text-sm font-semibold text-foreground">{title}</h2>}
            {subtitle && (
              <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>
            )}
          </div>
          {action}
        </div>
      )}
      {children != null && (
        <div className={noPadding ? "" : "p-5 sm:p-6"}>{children}</div>
      )}
    </div>
  );
}

export function StatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const styles: Record<string, string> = {
    completed: "bg-emerald-500/12 text-emerald-700 ring-emerald-500/25",
    running: "bg-amber-500/12 text-amber-800 ring-amber-500/25",
    pending: "bg-slate-500/10 text-slate-600 ring-slate-400/20",
    failed: "bg-red-500/12 text-red-700 ring-red-500/25",
  };
  const key = status.toLowerCase();
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ring-1 ring-inset",
        styles[key] ?? styles.pending,
        className
      )}
    >
      {status}
    </span>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon?: React.ComponentType<{ className?: string }>;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      {Icon && (
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-50 to-violet-50 text-accent shadow-inner">
          <Icon className="h-8 w-8" />
        </div>
      )}
      <h3 className="text-base font-semibold text-foreground">{title}</h3>
      {description && (
        <p className="mt-2 max-w-md text-sm text-muted-foreground">{description}</p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function LoadingState({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-14 text-sm text-muted-foreground">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-accent border-t-transparent" />
      {label}
    </div>
  );
}

export function Breadcrumb({
  items,
}: {
  items: { label: string; href?: string }[];
}) {
  return (
    <nav className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
      {items.map((item, i) => (
        <span key={item.label} className="flex items-center gap-1.5">
          {i > 0 && <span className="text-border">/</span>}
          {item.href ? (
            <Link href={item.href} className="transition-colors hover:text-accent">
              {item.label}
            </Link>
          ) : (
            <span className="font-medium text-foreground">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

export function QuickActionLink({
  href,
  icon: Icon,
  label,
  description,
  color = "blue",
}: {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  description?: string;
  color?: "blue" | "violet" | "emerald";
}) {
  const colors = {
    blue: "hover:border-blue-300 hover:bg-blue-50/80 group-hover:text-blue-600",
    violet: "hover:border-violet-300 hover:bg-violet-50/80 group-hover:text-violet-600",
    emerald: "hover:border-emerald-300 hover:bg-emerald-50/80 group-hover:text-emerald-600",
  };
  const iconColors = {
    blue: "bg-blue-500/10 text-blue-600",
    violet: "bg-violet-500/10 text-violet-600",
    emerald: "bg-emerald-500/10 text-emerald-600",
  };

  return (
    <Link
      href={href}
      className={cn(
        "group flex flex-1 min-w-[140px] items-center gap-3 rounded-xl border border-border/80 bg-white px-4 py-3.5 shadow-sm transition-all hover:shadow-md",
        colors[color]
      )}
    >
      <div
        className={cn(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
          iconColors[color]
        )}
      >
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-foreground">{label}</p>
        {description && (
          <p className="mt-0.5 text-[11px] text-muted-foreground">{description}</p>
        )}
      </div>
    </Link>
  );
}
