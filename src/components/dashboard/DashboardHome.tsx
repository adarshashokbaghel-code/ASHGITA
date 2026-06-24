"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  History,
  PlusCircle,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CampaignDocument } from "@/lib/db/campaigns";
import {
  EmptyState,
  LoadingState,
  PageHeader,
  QuickActionLink,
  StatCard,
  StatusBadge,
  WorkspaceCard,
} from "@/components/dashboard/workspace-ui";
import { formatISTDateShort } from "@/lib/format/india";

export function DashboardHome() {
  const [campaigns, setCampaigns] = useState<CampaignDocument[]>([]);
  const [kbCount, setKbCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/campaigns").then((r) => r.json()),
      fetch("/api/knowledge-base").then((r) => r.json()),
    ])
      .then(([campaignData, kbData]: [{ campaigns?: CampaignDocument[] }, { entries?: unknown[] }]) => {
        setCampaigns(campaignData.campaigns ?? []);
        setKbCount(kbData.entries?.length ?? 0);
      })
      .finally(() => setLoading(false));
  }, []);

  const completed = campaigns.filter((c) => c.status === "completed").length;
  const totalPlacements = campaigns.reduce((sum, c) => sum + (c.results?.length ?? 0), 0);
  const recent = campaigns.slice(0, 8);

  return (
    <div className="space-y-6">
      <PageHeader
        banner
        eyebrow="Workspace"
        title="Campaign Intelligence"
        description="Run YouTube placement analyses, store product context in your knowledge base, and revisit ranked inventory reports."
        action={
          <Link href="/campaign/new">
            <Button className="h-11 rounded-xl bg-gradient-to-r from-accent to-[#4d7cff] px-5 text-sm font-semibold text-white shadow-lg shadow-accent/25 hover:brightness-110">
              <PlusCircle className="h-4 w-4" />
              New Analysis
            </Button>
          </Link>
        }
      />

      <div className="flex flex-wrap gap-3">
        <QuickActionLink
          href="/campaign/new"
          icon={PlusCircle}
          label="New Analysis"
          description="Scrape, discover, score"
          color="blue"
        />
        <QuickActionLink
          href="/campaign/knowledge-base"
          icon={BookOpen}
          label="Knowledge Base"
          description="Save product context"
          color="violet"
        />
        <QuickActionLink
          href="/campaign/history"
          icon={History}
          label="Full History"
          description="Past placement runs"
          color="emerald"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Analyses"
          value={campaigns.length}
          icon={History}
          hint="All saved runs"
          variant="blue"
        />
        <StatCard
          label="Completed"
          value={completed}
          icon={TrendingUp}
          hint="Finished pipelines"
          variant="emerald"
        />
        <StatCard
          label="Placements Found"
          value={totalPlacements}
          icon={Target}
          hint="Across all campaigns"
          variant="violet"
        />
        <StatCard
          label="Knowledge Base"
          value={kbCount}
          icon={BookOpen}
          hint="Saved product contexts"
          variant="amber"
          trend={kbCount > 0 ? "Ready to import →" : undefined}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <WorkspaceCard
          className="lg:col-span-2"
          title="Recent Analyses"
          subtitle="Latest placement intelligence runs"
          accent="blue"
        >
          {loading ? (
            <LoadingState label="Loading analyses…" />
          ) : recent.length === 0 ? (
            <EmptyState
              icon={History}
              title="No analyses yet"
              description="Start your first YouTube placement intelligence run to discover context-matched inventory."
              action={
                <Link href="/campaign/new">
                  <Button className="rounded-xl bg-gradient-to-r from-accent to-[#4d7cff] text-white hover:brightness-110">
                    Start first analysis
                  </Button>
                </Link>
              }
            />
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                {recent.map((c) => (
                  <Link
                    key={c.campaign_id}
                    href={`/campaign/history/${c.campaign_id}`}
                    className="group flex flex-col rounded-xl border border-border/70 bg-gradient-to-br from-white to-slate-50/80 p-4 shadow-sm transition-all hover:border-accent/30 hover:shadow-md"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-accent/20 to-violet-500/10 text-sm font-bold text-accent">
                        {(c.context?.entity_name ?? c.campaign_name).charAt(0).toUpperCase()}
                      </div>
                      <StatusBadge status={c.status} />
                    </div>
                    <p className="mt-3 line-clamp-1 font-semibold text-foreground group-hover:text-accent transition-colors">
                      {c.campaign_name}
                    </p>
                    <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">
                      {c.context?.entity_name ?? "—"}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                      <span className="rounded-md bg-violet-500/10 px-2 py-0.5 font-medium text-violet-700">
                        {c.results?.length ?? 0} placements
                      </span>
                      <span>{c.config?.goal ?? "—"}</span>
                      <span>·</span>
                      <span>{formatISTDateShort(c.created_at)}</span>
                    </div>
                    <div className="mt-3 flex items-center gap-1 text-xs font-medium text-accent opacity-0 transition-opacity group-hover:opacity-100">
                      View report <ArrowRight className="h-3.5 w-3.5" />
                    </div>
                  </Link>
                ))}
              </div>
              {campaigns.length > 8 && (
                <div className="mt-5 border-t border-border/60 pt-4">
                  <Link
                    href="/campaign/history"
                    className="text-sm font-medium text-accent hover:underline"
                  >
                    View all {campaigns.length} analyses →
                  </Link>
                </div>
              )}
            </>
          )}
        </WorkspaceCard>

        <WorkspaceCard title="Pipeline" subtitle="What each analysis runs" accent="violet">
          <div className="space-y-3">
            {[
              { step: "1", label: "Context scrape & intelligence brief", color: "bg-blue-500/10 text-blue-600" },
              { step: "2", label: "Multi-lane YouTube discovery", color: "bg-violet-500/10 text-violet-600" },
              { step: "3", label: "Transcript + comment sentiment", color: "bg-emerald-500/10 text-emerald-600" },
              { step: "4", label: "Brand safety & placement scoring", color: "bg-amber-500/10 text-amber-700" },
            ].map((item) => (
              <div
                key={item.step}
                className="flex items-center gap-3 rounded-xl border border-border/60 bg-white px-3 py-2.5"
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${item.color}`}
                >
                  {item.step}
                </span>
                <span className="text-xs leading-snug text-muted-foreground">{item.label}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-50 to-violet-50 px-3 py-2.5 text-xs text-muted-foreground">
            <Sparkles className="h-4 w-4 shrink-0 text-accent" />
            IST-optimised scheduling included in every report
          </div>
        </WorkspaceCard>
      </div>
    </div>
  );
}
