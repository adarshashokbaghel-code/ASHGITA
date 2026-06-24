"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, PlusCircle } from "lucide-react";
import { ContextBriefPanel } from "@/components/campaign/ContextBriefPanel";
import { VideoResultsList } from "@/components/campaign/VideoResults";
import { Button } from "@/components/ui/button";
import type { CampaignDocument } from "@/lib/db/campaigns";
import {
  LoadingState,
  PageHeader,
  StatCard,
  StatusBadge,
  WorkspaceCard,
} from "@/components/dashboard/workspace-ui";
import { formatISTDateShort } from "@/lib/format/india";

export function CampaignHistoryDetail({ campaignId }: { campaignId: string }) {
  const [campaign, setCampaign] = useState<CampaignDocument | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/campaigns/${campaignId}`)
      .then((r) => r.json())
      .then((data: { campaign?: CampaignDocument; error?: string }) => {
        if (data.campaign) {
          setCampaign(data.campaign);
        } else {
          setError(data.error ?? "Campaign not found");
        }
      })
      .catch(() => setError("Failed to load campaign"))
      .finally(() => setLoading(false));
  }, [campaignId]);

  if (loading) {
    return <LoadingState label="Loading analysis report…" />;
  }

  if (error || !campaign) {
    return (
      <WorkspaceCard>
        <div className="py-12 text-center">
          <p className="text-sm text-destructive">{error ?? "Not found"}</p>
          <Link href="/campaign/history" className="mt-4 inline-block">
            <Button variant="outline" size="sm" className="rounded-xl">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to history
            </Button>
          </Link>
        </div>
      </WorkspaceCard>
    );
  }

  const topScore = campaign.results?.[0]?.placement_score;

  return (
    <div className="space-y-6">
      <PageHeader
        banner
        eyebrow="Analysis Report"
        title={campaign.campaign_name}
        description={`${campaign.context?.entity_name ?? "—"} · ${campaign.config?.goal ?? "—"} · ${formatISTDateShort(campaign.created_at)}`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={campaign.status} />
            <Link href="/campaign/new">
              <Button className="h-11 rounded-xl bg-gradient-to-r from-accent to-[#4d7cff] px-5 text-white shadow-lg shadow-accent/25 hover:brightness-110">
                <PlusCircle className="h-4 w-4" />
                New Analysis
              </Button>
            </Link>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Placements"
          value={campaign.results?.length ?? 0}
          variant="violet"
          hint="Ranked videos"
        />
        <StatCard
          label="Videos Searched"
          value={campaign.config?.videos_to_search ?? "—"}
          variant="blue"
          hint="Discovery pool"
        />
        <StatCard
          label="Videos Analyzed"
          value={campaign.config?.videos_to_analyze ?? "—"}
          variant="emerald"
          hint="Full enrichment"
        />
        <StatCard
          label="Top Score"
          value={topScore != null ? `${topScore}%` : "—"}
          variant="amber"
          hint="Best placement"
        />
      </div>

      <WorkspaceCard
        title="Intelligence Brief"
        subtitle="Scraped context and campaign strategy"
        accent="violet"
      >
        <ContextBriefPanel analysis={campaign.context} adSchedule={campaign.ad_schedule} />
      </WorkspaceCard>

      <WorkspaceCard
        title="Placement Report"
        subtitle={`${campaign.results?.length ?? 0} ranked videos`}
        accent="blue"
        noPadding
      >
        <VideoResultsList videos={campaign.results ?? []} />
      </WorkspaceCard>
    </div>
  );
}
