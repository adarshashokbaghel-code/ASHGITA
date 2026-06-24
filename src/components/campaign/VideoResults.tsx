"use client";

import { useState } from "react";
import Image from "next/image";
import {
  ChevronDown,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import { Panel, StatBlock } from "@/components/design-system";
import type { EnrichedVideoResult, PlacementArchetype } from "@/lib/types/context";
import {
  formatINR,
  formatISTDateShort,
  formatViewsIN,
} from "@/lib/format/india";
import { cn } from "@/lib/utils";

function ArchetypeBadge({
  archetype,
  conquestTarget,
}: {
  archetype?: PlacementArchetype;
  conquestTarget?: string;
}) {
  if (!archetype) return <span className="text-muted-foreground">—</span>;

  const styles: Record<PlacementArchetype, string> = {
    conquest: "border-destructive/30 bg-destructive/10 text-destructive",
    comparison: "border-accent/30 bg-accent/10 text-accent",
    intent: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
    adjacent: "border-border text-muted-foreground",
    persona: "border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-400",
    brand: "border-accent/20 text-accent",
  };

  return (
    <div className="flex flex-col gap-0.5">
      <span
        className={cn(
          "inline-flex w-fit rounded-md border px-1.5 py-0.5 font-mono text-[10px] uppercase",
          styles[archetype]
        )}
      >
        {archetype}
      </span>
      {conquestTarget && (
        <span className="text-[10px] text-muted-foreground">vs {conquestTarget}</span>
      )}
    </div>
  );
}

function ScoreBar({ value, label }: { value: number; label: string }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-[11px]">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-mono font-medium">{value}%</span>
      </div>
      <div className="h-1 overflow-hidden rounded-full bg-muted">
        <div
          className="h-1 rounded-full bg-accent transition-all"
          style={{ width: `${Math.min(100, value)}%` }}
        />
      </div>
    </div>
  );
}

function SentimentBadge({ sentiment }: { sentiment?: string }) {
  const styles: Record<string, string> = {
    Positive: "border-accent/30 bg-accent/10 text-accent",
    Neutral: "border-border text-muted-foreground",
    Negative: "border-destructive/30 bg-destructive/10 text-destructive",
    Mixed: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  };

  if (!sentiment) return <span className="text-muted-foreground">—</span>;

  return (
    <span
      className={cn(
        "inline-flex w-fit rounded-md border px-1.5 py-0.5 font-mono text-[10px] uppercase",
        styles[sentiment] ?? styles.Neutral
      )}
    >
      {sentiment}
    </span>
  );
}

function VideoDetailRow({ video }: { video: EnrichedVideoResult }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <tr
        className="cursor-pointer hover:bg-muted/30"
        onClick={() => setOpen(!open)}
      >
        <td className="table-cell w-8">
          {open ? (
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          ) : (
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          )}
        </td>
        <td className="table-cell w-16">
          {video.thumbnail_url ? (
            <Image
              src={video.thumbnail_url}
              alt=""
              width={56}
              height={32}
              className="h-8 w-14 rounded-md object-cover"
            />
          ) : (
            <div className="h-8 w-14 rounded-md bg-muted" />
          )}
        </td>
        <td className="table-cell max-w-[280px]">
          <p className="line-clamp-1 font-medium">{video.title}</p>
          <p className="text-[11px] text-muted-foreground">{video.channel_title}</p>
        </td>
        <td className="table-cell hidden sm:table-cell">
          <ArchetypeBadge
            archetype={video.placement_archetype}
            conquestTarget={video.conquest_target}
          />
        </td>
        <td className="table-cell font-mono text-xs">
          {video.placement_score}%
        </td>
        <td className="table-cell font-mono text-xs hidden lg:table-cell">
          {video.engagement_rate !== undefined
            ? `${(video.engagement_rate * 100).toFixed(2)}%`
            : "—"}
        </td>
        <td className="table-cell font-mono text-xs">
          {video.suitability.mindset_score ?? video.suitability.suitability_score}%
        </td>
        <td className="table-cell hidden text-xs lg:table-cell">
          <span
            className={cn(
              "rounded-md border px-1.5 py-0.5 font-mono text-[10px] uppercase",
              video.suitability.suitability_label === "Excellent" && "border-accent/30 bg-accent/10 text-accent",
              video.suitability.suitability_label === "Strong" && "border-accent/20 text-accent",
              (video.suitability.suitability_label === "Moderate" ||
                video.suitability.suitability_label === "Weak") &&
                "border-border text-muted-foreground"
            )}
          >
            {video.suitability.suitability_label}
          </span>
        </td>
        <td className="table-cell hidden text-xs md:table-cell">
          {formatViewsIN(video.view_count)}
        </td>
        <td className="table-cell hidden text-xs md:table-cell">
          {formatISTDateShort(video.published_at)}
        </td>
        <td className="table-cell hidden text-xs xl:table-cell">
          {video.suitability.ad_duration_recommendation ?? "—"}
        </td>
        <td className="table-cell hidden text-xs xl:table-cell">
          {video.suitability.placement_moment ?? "—"}
        </td>
        <td className="table-cell hidden text-xs xl:table-cell">
          {video.duration ?? "—"}
        </td>
        <td className="table-cell text-xs">{video.intent}</td>
        <td className="table-cell">
          <a
            href={video.video_url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1 text-xs text-accent hover:underline"
          >
            Open
            <ExternalLink className="h-3 w-3" />
          </a>
        </td>
      </tr>
      {open && (
        <tr className="bg-muted/20">
          <td colSpan={13} className="border-t border-border p-4">
            <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
              <div className="space-y-4">
                {(video.placement_rationale || video.why_not_keyword_match) && (
                  <div className="rounded-lg border border-accent/20 bg-accent/[0.03] p-3">
                    <p className="data-label">Strategic Placement</p>
                    {video.placement_archetype && (
                      <div className="mt-2">
                        <ArchetypeBadge
                          archetype={video.placement_archetype}
                          conquestTarget={video.conquest_target}
                        />
                      </div>
                    )}
                    {video.placement_rationale && (
                      <p className="mt-2 text-xs leading-relaxed">{video.placement_rationale}</p>
                    )}
                    {video.why_not_keyword_match && (
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        {video.why_not_keyword_match}
                      </p>
                    )}
                  </div>
                )}

                {video.description && (
                  <div>
                    <p className="data-label">Video Description</p>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {video.description}
                    </p>
                  </div>
                )}

                <div>
                  <p className="data-label">Placement Rationale</p>
                  <ul className="mt-2 space-y-1">
                    {video.suitability.why_suited.map((r, i) => (
                      <li key={i} className="text-xs leading-relaxed">
                        <span className="mr-2 text-accent">›</span>
                        {r}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <div className="workspace-inset p-3">
                    <p className="data-label">Matched Query</p>
                    <p className="mt-1 text-xs font-medium">
                      {video.search_query_matched ?? "—"}
                    </p>
                    {video.search_bucket && (
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        Bucket: {video.search_bucket}
                      </p>
                    )}
                  </div>
                  <div className="workspace-inset p-3">
                    <p className="data-label">Engagement Rate</p>
                    <p className="mt-1 text-xs font-medium">
                      {video.engagement_rate !== undefined
                        ? `${(video.engagement_rate * 100).toFixed(2)}%`
                        : "—"}
                    </p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {video.like_count?.toLocaleString() ?? 0} likes ·{" "}
                      {video.comment_count?.toLocaleString() ?? 0} comments
                    </p>
                  </div>
                  <div className="workspace-inset p-3">
                    <p className="data-label">Transcript Sentiment</p>
                    <div className="mt-1">
                      <SentimentBadge sentiment={video.transcript_sentiment} />
                    </div>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      Source: {video.transcript_source ?? "transcript"}
                    </p>
                  </div>
                  <div className="workspace-inset p-3">
                    <p className="data-label">Comment Sentiment</p>
                    <div className="mt-1">
                      <SentimentBadge sentiment={video.comments?.sentiment} />
                    </div>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      Intent: {video.comments?.purchase_intent ?? video.intent}
                    </p>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <div className="workspace-inset p-3">
                    <p className="data-label">Schedule (IST)</p>
                    <p className="mt-1 text-xs font-medium">
                      {video.suitability.best_timing}
                    </p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {video.suitability.timing_rationale}
                    </p>
                  </div>
                  <div className="workspace-inset p-3">
                    <p className="data-label">Ad Format · Duration</p>
                    <p className="mt-1 text-xs font-medium">
                      {video.suitability.recommended_ad_format}
                    </p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {video.suitability.ad_duration_recommendation ?? "30s skippable"}
                    </p>
                  </div>
                  <div className="workspace-inset p-3">
                    <p className="data-label">Placement Moment</p>
                    <p className="mt-1 text-xs font-medium">
                      {video.suitability.placement_moment ?? "Pre-roll"}
                    </p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      Mindset: {video.suitability.mindset_score ?? video.suitability.suitability_score}%
                    </p>
                  </div>
                </div>

                {video.suitability.risks.length > 0 && (
                  <div className="rounded-lg border border-destructive/20 bg-destructive/[0.04] p-3">
                    <p className="data-label text-destructive">Risk Flags</p>
                    <ul className="mt-1 space-y-0.5">
                      {video.suitability.risks.map((r, i) => (
                        <li key={i} className="text-xs text-destructive/90">
                          {r}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <ScoreBar value={video.placement_score} label="Placement Score" />
                {video.placement_breakdown?.sentiment_score !== undefined && (
                  <ScoreBar
                    value={video.placement_breakdown.sentiment_score}
                    label="Sentiment Score"
                  />
                )}
                <ScoreBar
                  value={video.suitability.mindset_score ?? video.suitability.suitability_score}
                  label="Mindset Score"
                />
                <ScoreBar value={video.match_score} label="Context Match" />
                {video.audience_match_score !== undefined && (
                  <ScoreBar value={video.audience_match_score} label="Audience Match" />
                )}
                <ScoreBar
                  value={video.suitability.suitability_score}
                  label="Suitability"
                />
                {video.ai_slop_flag && (
                  <p className="text-[11px] text-destructive">AI slop signal detected</p>
                )}
                {video.frame_analysis?.placement_moments && video.frame_analysis.placement_moments.length > 0 && (
                  <div>
                    <p className="data-label">Frame Placement Moments</p>
                    <ul className="mt-1 space-y-0.5">
                      {video.frame_analysis.placement_moments.map((m) => (
                        <li key={`${m.timestamp_sec}-${m.label}`} className="text-[11px] text-muted-foreground">
                          {m.label} @ {m.timestamp_sec}s — {m.rationale}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <div>
                  <p className="data-label">Topics Matched</p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {video.suitability.topics_matched.map((t) => (
                      <span
                        key={t}
                        className="rounded-md border border-accent/20 bg-accent/[0.04] px-1.5 py-0.5 text-[10px] text-accent"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="data-label">Transcript Topics</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {video.transcript_topics.join(" · ")}
                  </p>
                </div>
                <div>
                  <p className="data-label">Audience Alignment</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {video.suitability.audience_alignment}
                  </p>
                </div>
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

const ARCHETYPE_TABS: Array<{ id: "all" | PlacementArchetype; label: string }> = [
  { id: "all", label: "All" },
  { id: "conquest", label: "Conquest" },
  { id: "comparison", label: "Comparison" },
  { id: "intent", label: "Intent" },
  { id: "adjacent", label: "Adjacent" },
  { id: "persona", label: "Persona" },
  { id: "brand", label: "Brand" },
];

export function VideoResultsList({
  videos,
  budgetInr,
}: {
  videos: EnrichedVideoResult[];
  budgetInr?: number;
}) {
  const [archetypeFilter, setArchetypeFilter] = useState<"all" | PlacementArchetype>("all");

  const filtered =
    archetypeFilter === "all"
      ? videos
      : videos.filter((v) => v.placement_archetype === archetypeFilter);

  if (videos.length === 0) {
    return (
      <Panel title="Placement Report">
        <p className="text-sm text-muted-foreground">
          No qualifying placements returned. Expand search queries or increase candidate pool.
        </p>
      </Panel>
    );
  }

  const avgScore = Math.round(
    filtered.reduce((s, v) => s + v.placement_score, 0) / Math.max(filtered.length, 1)
  );
  const excellent = filtered.filter(
    (v) => v.suitability.suitability_label === "Excellent"
  ).length;
  const conquestCount = videos.filter((v) => v.placement_archetype === "conquest").length;

  return (
    <div className="space-y-4">
      <div className="workspace-surface grid gap-px bg-border sm:grid-cols-2 lg:grid-cols-5">
        <StatBlock label="Placements" value={String(filtered.length)} />
        <StatBlock label="Avg Placement" value={`${avgScore}%`} accent />
        <StatBlock label="Excellent Fit" value={String(excellent)} />
        <StatBlock label="Conquest" value={String(conquestCount)} />
        {budgetInr !== undefined && (
          <StatBlock label="Campaign Budget" value={formatINR(budgetInr)} />
        )}
      </div>

      <div className="flex flex-wrap gap-1.5 rounded-xl border border-border bg-card p-2">
        {ARCHETYPE_TABS.map((tab) => {
          const count =
            tab.id === "all"
              ? videos.length
              : videos.filter((v) => v.placement_archetype === tab.id).length;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setArchetypeFilter(tab.id)}
              className={cn(
                "rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors",
                archetypeFilter === tab.id
                  ? "border-accent bg-accent/10 text-accent"
                  : "border-transparent text-muted-foreground hover:bg-muted/50"
              )}
            >
              {tab.label}
              <span className="ml-1 font-mono text-[10px] opacity-70">({count})</span>
            </button>
          );
        })}
      </div>

      <Panel
        title="Placement Inventory"
        subtitle="Filter by placement archetype — conquest, comparison, intent, and adjacent inventory"
        noPadding
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse">
            <thead>
              <tr>
                <th className="table-head w-8" />
                <th className="table-head w-16">Thumb</th>
                <th className="table-head">Video / Channel</th>
                <th className="table-head hidden sm:table-cell">Archetype</th>
                <th className="table-head">Placement</th>
                <th className="table-head hidden lg:table-cell">Engagement</th>
                <th className="table-head">Mindset</th>
                <th className="table-head hidden lg:table-cell">Fit</th>
                <th className="table-head hidden md:table-cell">Views</th>
                <th className="table-head hidden md:table-cell">Published</th>
                <th className="table-head hidden xl:table-cell">Ad Length</th>
                <th className="table-head hidden xl:table-cell">Placement</th>
                <th className="table-head hidden xl:table-cell">Video Dur.</th>
                <th className="table-head">Intent</th>
                <th className="table-head w-16">Link</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((video) => (
                <VideoDetailRow key={video.video_id} video={video} />
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
