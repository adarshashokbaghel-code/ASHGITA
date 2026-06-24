"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  BookOpen,
  ChevronRight,
  History,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { Breadcrumb } from "@/components/dashboard/workspace-ui";
import { ToastProvider } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

const NAV_MAIN = [
  { href: "/campaign", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/campaign/new", label: "New Analysis", icon: PlusCircle, highlight: true },
];

const NAV_DATA = [
  { href: "/campaign/history", label: "Analysis History", icon: History },
  { href: "/campaign/knowledge-base", label: "Knowledge Base", icon: BookOpen },
];

function getBreadcrumbs(pathname: string) {
  if (pathname === "/campaign") return [{ label: "Overview" }];
  if (pathname === "/campaign/new")
    return [{ label: "Overview", href: "/campaign" }, { label: "New Analysis" }];
  if (pathname === "/campaign/history")
    return [{ label: "Overview", href: "/campaign" }, { label: "Analysis History" }];
  if (pathname.startsWith("/campaign/history/")) {
    return [
      { label: "Overview", href: "/campaign" },
      { label: "History", href: "/campaign/history" },
      { label: "Report" },
    ];
  }
  if (pathname === "/campaign/knowledge-base") {
    return [{ label: "Overview", href: "/campaign" }, { label: "Knowledge Base" }];
  }
  return [{ label: "Workspace" }];
}

function NavLink({
  href,
  label,
  icon: Icon,
  exact,
  highlight,
  onClick,
}: {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  exact?: boolean;
  highlight?: boolean;
  onClick?: () => void;
}) {
  const pathname = usePathname();
  const active = exact
    ? pathname === href
    : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      onClick={onClick}
      className={cn(
        "group relative flex items-center gap-3 rounded-xl px-2.5 py-2 text-[13px] font-medium transition-all",
        active
          ? "bg-gradient-to-r from-blue-50 via-white to-violet-50/80 text-accent shadow-sm ring-1 ring-blue-100/80"
          : highlight
            ? "text-foreground hover:bg-blue-50/60 hover:text-accent"
            : "text-muted-foreground hover:bg-slate-50 hover:text-foreground"
      )}
    >
      {active && (
        <span
          className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-gradient-to-b from-accent to-[#4d7cff]"
          aria-hidden
        />
      )}
      <span
        className={cn(
          "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-all",
          active
            ? "bg-gradient-to-br from-accent to-[#4d7cff] text-white shadow-md shadow-accent/20"
            : highlight
              ? "bg-blue-500/10 text-accent group-hover:bg-blue-500/15"
              : "bg-slate-100 text-muted-foreground group-hover:bg-blue-50 group-hover:text-accent"
        )}
      >
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {active && <ChevronRight className="h-3.5 w-3.5 shrink-0 text-accent/60" />}
    </Link>
  );
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <>
      <div className="relative overflow-hidden border-b border-border/60 px-4 py-5">
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#eef3ff] via-white to-[#f5f0ff]"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-blue-400/10 blur-2xl"
          aria-hidden
        />
        <Link
          href="/campaign"
          onClick={onNavigate}
          className="relative flex items-center gap-3"
        >
          <BrandLogo variant="mark" linked={false} showProductName={false} />
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-semibold tracking-tight text-foreground">
              ASHGITA
            </p>
            <p className="truncate text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
              Placement Workspace
            </p>
          </div>
        </Link>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4">
        <p className="mb-2 px-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/70">
          Workspace
        </p>
        <nav className="space-y-1">
          {NAV_MAIN.map((item) => (
            <NavLink key={item.href} {...item} onClick={onNavigate} />
          ))}
        </nav>

        <p className="mb-2 mt-6 px-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/70">
          Data
        </p>
        <nav className="space-y-1">
          {NAV_DATA.map((item) => (
            <NavLink key={item.href} {...item} onClick={onNavigate} />
          ))}
        </nav>
      </div>

      <div className="border-t border-border/60 p-4">
        <div className="rounded-xl border border-emerald-200/70 bg-gradient-to-br from-emerald-50/80 to-white px-3.5 py-3 shadow-sm">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-40" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            <p className="text-[11px] font-semibold text-emerald-800">Live · YouTube API</p>
          </div>
          <p className="mt-1 text-[10px] text-muted-foreground">India · INR · IST</p>
        </div>
        <Link
          href="/"
          onClick={onNavigate}
          className="mt-3 flex items-center gap-2 rounded-xl border border-border/70 bg-white px-3 py-2.5 text-xs font-medium text-muted-foreground shadow-sm transition-all hover:border-blue-200 hover:bg-blue-50/50 hover:text-accent"
        >
          <Home className="h-3.5 w-3.5" />
          Marketing site
        </Link>
      </div>
    </>
  );
}

function HeaderActions() {
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/");
      router.refresh();
    } catch {
      setLoggingOut(false);
    }
  }

  return (
    <div className="flex shrink-0 items-center gap-2">
      <button
        type="button"
        onClick={handleLogout}
        disabled={loggingOut}
        className="inline-flex items-center gap-2 rounded-xl border border-border bg-white px-3 py-2 text-xs font-medium text-muted-foreground shadow-sm transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-60"
      >
        <LogOut className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">{loggingOut ? "Signing out…" : "Logout"}</span>
      </button>
      <Link
        href="/campaign/new"
        className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-accent to-[#4d7cff] px-4 py-2 text-xs font-semibold text-white shadow-md shadow-accent/20 transition hover:brightness-110"
      >
        <PlusCircle className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">New Analysis</span>
        <span className="sm:hidden">New</span>
      </Link>
    </div>
  );
}

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const breadcrumbs = getBreadcrumbs(pathname);

  return (
    <ToastProvider>
    <div className="flex min-h-screen bg-[#eef1f8] workspace-root">
      {/* Desktop sidebar */}
      <aside className="hidden w-[248px] shrink-0 flex-col border-r border-border/70 bg-white shadow-[1px_0_24px_-12px_rgba(0,82,255,0.08)] lg:flex xl:w-[260px]">
        <SidebarContent />
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-slate-900/20 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
          />
          <aside className="relative flex h-full w-[280px] max-w-[85vw] flex-col border-r border-border/70 bg-white shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-4 z-10 flex h-8 w-8 items-center justify-center rounded-xl border border-border bg-white text-muted-foreground shadow-sm hover:bg-slate-50 hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 border-b border-border/60 bg-white/90 shadow-sm backdrop-blur-md">
          <div className="flex h-14 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-white text-foreground shadow-sm lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-4 w-4" />
              </button>
              <Breadcrumb items={breadcrumbs} />
            </div>
            <HeaderActions />
          </div>
        </header>

        <main className="flex-1 overflow-x-hidden">
          <div className="w-full px-4 py-5 sm:px-6 lg:px-8 lg:py-7">{children}</div>
        </main>
      </div>
    </div>
    </ToastProvider>
  );
}
