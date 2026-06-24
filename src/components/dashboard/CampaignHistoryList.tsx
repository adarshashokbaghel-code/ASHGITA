"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { History, PlusCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CampaignDocument } from "@/lib/db/campaigns";
import {
  EmptyState,
  LoadingState,
  PageHeader,
  StatusBadge,
  WorkspaceCard,
} from "@/components/dashboard/workspace-ui";
import { formatISTDateShort } from "@/lib/format/india";

export function CampaignHistoryList() {
  const [campaigns, setCampaigns] = useState<CampaignDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    fetch("/api/campaigns")
      .then((r) => r.json())
      .then((data: { campaigns?: CampaignDocument[] }) => {
        setCampaigns(data.campaigns ?? []);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = campaigns.filter((c) => {
    const q = search.toLowerCase();
    if (!q) return true;
    return (
      c.campaign_name.toLowerCase().includes(q) ||
      c.context?.entity_name?.toLowerCase().includes(q) ||
      c.config?.goal?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <PageHeader
        banner
        eyebrow="Data"
        title="Analysis History"
        description="Every YouTube placement intelligence run — searchable, persistent, and reopenable."
        action={
          <Link href="/campaign/new">
            <Button className="h-11 rounded-xl bg-gradient-to-r from-accent to-[#4d7cff] px-5 text-white shadow-lg shadow-accent/25 hover:brightness-110">
              <PlusCircle className="h-4 w-4" />
              New Analysis
            </Button>
          </Link>
        }
      />

      <WorkspaceCard
        title="All Campaigns"
        subtitle={`${filtered.length} of ${campaigns.length} analyses`}
        accent="blue"
        action={
          <input
            type="search"
            placeholder="Search campaigns…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-9 w-full min-w-[200px] rounded-xl border border-border bg-white px-3 text-xs shadow-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20 sm:w-64"
          />
        }
      >
        {loading ? (
          <LoadingState />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={History}
            title={campaigns.length === 0 ? "No analyses saved" : "No matches"}
            description={
              campaigns.length === 0
                ? "Completed runs appear here automatically."
                : "Try a different search term."
            }
            action={
              campaigns.length === 0 ? (
                <Link href="/campaign/new">
                  <Button className="rounded-xl bg-gradient-to-r from-accent to-[#4d7cff] text-white">
                    Start analysis
                  </Button>
                </Link>
              ) : undefined
            }
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {filtered.map((c) => (
              <Link
                key={c.campaign_id}
                href={`/campaign/history/${c.campaign_id}`}
                className="group flex flex-col rounded-xl border border-border/70 bg-gradient-to-br from-white to-blue-50/30 p-4 shadow-sm transition-all hover:border-accent/40 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-accent/20 to-blue-500/10 text-base font-bold text-accent">
                    {(c.context?.entity_name ?? c.campaign_name).charAt(0).toUpperCase()}
                  </div>
                  <StatusBadge status={c.status} />
                </div>
                <h3 className="mt-3 line-clamp-2 font-semibold leading-snug text-foreground group-hover:text-accent transition-colors">
                  {c.campaign_name}
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {c.context?.entity_name ?? "—"}
                </p>
                <div className="mt-auto pt-4">
                  <div className="flex flex-wrap gap-2 text-[11px]">
                    <span className="rounded-lg bg-violet-500/10 px-2 py-1 font-semibold text-violet-700">
                      {c.results?.length ?? 0} placements
                    </span>
                    <span className="rounded-lg bg-slate-100 px-2 py-1 text-muted-foreground">
                      {c.config?.goal ?? "—"}
                    </span>
                  </div>
                  <p className="mt-2 font-mono text-[10px] text-muted-foreground">
                    {formatISTDateShort(c.created_at)} · {c.campaign_id.slice(0, 8)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </WorkspaceCard>
    </div>
  );
}
