import { v4 as uuidv4 } from "uuid";
import type { SSESend } from "@/lib/sse/encoder";
import {
  planFullDiscoveryQueries,
  getTierLimits,
  type PlacementLane,
} from "@/lib/placement/strategy-planner";
import {
  batchClassifyVideos,
  filterMisclassifiedConquest,
} from "@/lib/placement/archetype-classifier";
import { scoreTier1Description } from "@/lib/placement/tier1-scorer";
import {
  deriveRelevanceLanguage,
  discoverYouTubeVideos,
  getMaxPlannedQueries,
} from "@/lib/youtube/search";
import {
  discoverConquestChannelVideos,
  getConquestChannelBudget,
} from "@/lib/youtube/channel-discovery";
import { analyzeTranscript } from "@/lib/services/transcript";
import { analyzeComments } from "@/lib/youtube/comments";
import { analyzeVideoFrames } from "@/lib/video/frame-analyzer";
import { inferAudienceProfile } from "@/lib/services/audience-inference";
import { matchContext } from "@/lib/services/match";
import { analyzeSuitability } from "@/lib/services/suitability";
import { checkBrandSafety } from "@/lib/services/recommend";
import {
  calculatePlacementScore,
  combinedIntentScore,
  combinedSentimentScore,
  combinedSlopLikelihood,
  engagementToScore,
  shouldRejectPlacement,
} from "@/lib/scoring/engine";
import type { DiscoveryPipelineInput } from "@/lib/pipeline/types";
import type { EnrichedVideoResult } from "@/lib/types/context";
import type { CommentAnalysis, FrameAnalysis, YouTubeVideo } from "@/lib/types/campaign";
import { saveDiscoveryCampaign } from "@/lib/db/discovery";

const ENRICH_CONCURRENCY = 3;

async function runPool<T, R>(
  items: T[],
  concurrency: number,
  fn: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let cursor = 0;

  async function worker() {
    while (cursor < items.length) {
      const i = cursor++;
      results[i] = await fn(items[i], i);
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, () => worker())
  );
  return results;
}

function buildContextText(context: DiscoveryPipelineInput["contextAnalysis"]) {
  return [
    context.entity_name,
    context.summary,
    context.category,
    context.industry,
    ...context.keywords,
    ...context.mindset_signals,
  ].join(" ");
}

function dedupeVideos(videos: YouTubeVideo[]): YouTubeVideo[] {
  const seen = new Set<string>();
  return videos.filter((v) => {
    if (seen.has(v.video_id)) return false;
    seen.add(v.video_id);
    return true;
  });
}

function tagLaneOnVideos(videos: YouTubeVideo[], lane: PlacementLane): YouTubeVideo[] {
  return videos.map((v) => ({
    ...v,
    discovery_lane: v.discovery_lane ?? lane.archetype,
    placement_archetype: v.placement_archetype ?? lane.archetype,
  }));
}

interface Tier2Bundle {
  transcript: Awaited<ReturnType<typeof analyzeTranscript>>;
  comments: CommentAnalysis;
  match_score: number;
  safety: { safe: boolean };
}

async function enrichTier2(
  video: YouTubeVideo,
  input: DiscoveryPipelineInput,
  contextText: string
): Promise<Tier2Bundle | null> {
  const { contextAnalysis, campaignConfig } = input;

  const [transcript, comments] = await Promise.all([
    analyzeTranscript(video.video_id, video),
    analyzeComments(video.video_id, video.title),
  ]);

  const safetyText = [
    video.title,
    video.description ?? "",
    transcript.raw_excerpt ?? "",
    comments.top_themes.join(" "),
  ].join(" ");

  const safety = await checkBrandSafety(safetyText.slice(0, 8000));
  if (!safety.safe) return null;

  const videoText = [
    video.title,
    video.description ?? "",
    transcript.primary_topic,
    ...transcript.keywords,
    ...comments.top_themes,
  ].join(" ");

  const match = await matchContext(
    contextText,
    videoText,
    contextAnalysis.entity_name,
    video.video_id
  );

  return { transcript, comments, match_score: match.match_score, safety };
}

async function enrichTier3Full(
  video: YouTubeVideo,
  input: DiscoveryPipelineInput,
  contextText: string,
  tier2: Tier2Bundle
): Promise<EnrichedVideoResult | null> {
  const { contextAnalysis, campaignConfig } = input;
  const { transcript, comments } = tier2;

  const frames = await analyzeVideoFrames(video);

  const suitability = await analyzeSuitability(
    contextAnalysis,
    video,
    transcript,
    tier2.match_score,
    campaignConfig.goal
  );

  const audience = inferAudienceProfile(
    campaignConfig,
    transcript,
    comments,
    frames,
    video
  );

  const aiSlop = combinedSlopLikelihood(frames, comments);
  const intentScore = combinedIntentScore(transcript, comments);
  const sentimentScore = combinedSentimentScore(transcript, comments);
  const engagementQuality = engagementToScore(
    video.engagement_rate,
    video.channel_subscriber_count
  );

  const mindsetScore = Math.round(
    ((suitability.mindset_score ?? suitability.suitability_score) + frames.mindset_score) / 2
  );

  const placement = calculatePlacementScore({
    contextMatch: tier2.match_score,
    suitabilityScore: suitability.suitability_score,
    mindsetScore,
    audienceMatch: audience.audience_match_score,
    intentMatch: intentScore,
    sentimentMatch: sentimentScore,
    engagementQuality,
    brandSafety: 100,
    aiSlopLikelihood: aiSlop,
    campaignGoal: campaignConfig.goal,
    placementArchetype: video.placement_archetype,
    conquestTarget: video.conquest_target,
    competitorMentions: comments.competitor_mentions,
    entityName: contextAnalysis.entity_name,
  });

  const rejectReason = shouldRejectPlacement({
    brandSafe: tier2.safety.safe,
    suitabilityLabel: suitability.suitability_label,
    aiSlop,
    placementScore: placement.placement_score,
  });

  if (rejectReason) return null;

  const topMoment = frames.placement_moments[0];
  const placementRationale =
    video.placement_rationale ??
    (video.placement_archetype === "conquest" && video.conquest_target
      ? `Run ad on ${video.conquest_target} content — viewers comparing alternatives`
      : suitability.why_suited[0]);

  return {
    video_id: video.video_id,
    title: video.title,
    channel_id: video.channel_id,
    channel_title: video.channel_title,
    description: video.description,
    thumbnail_url: video.thumbnail_url,
    video_url: `https://www.youtube.com/watch?v=${video.video_id}`,
    published_at: video.published_at,
    view_count: video.view_count,
    duration: video.duration,
    duration_seconds: video.duration_seconds,
    like_count: video.like_count,
    comment_count: video.comment_count,
    engagement_rate: video.engagement_rate,
    channel_subscriber_count: video.channel_subscriber_count,
    match_score: tier2.match_score,
    context_score: tier2.match_score,
    placement_score: placement.placement_score,
    transcript_topics: [transcript.primary_topic, ...transcript.secondary_topics],
    transcript_sentiment: transcript.sentiment,
    intent: transcript.purchase_intent,
    suitability: {
      ...suitability,
      mindset_score: mindsetScore,
      placement_moment:
        suitability.placement_moment ??
        (topMoment ? `${topMoment.label} @ ${topMoment.timestamp_sec}s` : undefined),
    },
    search_query_matched: video.search_query_matched,
    search_bucket: video.search_bucket,
    discovery_score: video.discovery_score,
    transcript_source: transcript.transcript_source,
    comments,
    frame_analysis: frames,
    placement_breakdown: placement,
    audience_match_score: audience.audience_match_score,
    ai_slop_flag: aiSlop !== "low",
    placement_archetype: video.placement_archetype,
    conquest_target: video.conquest_target,
    discovery_lane: video.discovery_lane,
    placement_rationale: placementRationale,
    why_not_keyword_match: video.why_not_keyword_match,
    tier_reached: "full",
  };
}

function buildTier2Result(
  video: YouTubeVideo,
  input: DiscoveryPipelineInput,
  tier2: Tier2Bundle,
  tier1Score: number
): EnrichedVideoResult {
  const { transcript, comments, match_score } = tier2;
  const intentScore = combinedIntentScore(transcript, comments);
  const sentimentScore = combinedSentimentScore(transcript, comments);
  const engagementQuality = engagementToScore(
    video.engagement_rate,
    video.channel_subscriber_count
  );

  const placement = calculatePlacementScore({
    contextMatch: match_score,
    suitabilityScore: match_score,
    mindsetScore: match_score,
    audienceMatch: 55,
    intentMatch: intentScore,
    sentimentMatch: sentimentScore,
    engagementQuality,
    brandSafety: 100,
    aiSlopLikelihood: comments.ai_slop_likelihood,
    campaignGoal: input.campaignConfig.goal,
    placementArchetype: video.placement_archetype,
    conquestTarget: video.conquest_target,
    competitorMentions: comments.competitor_mentions,
    entityName: input.contextAnalysis.entity_name,
  });

  return {
    video_id: video.video_id,
    title: video.title,
    channel_id: video.channel_id,
    channel_title: video.channel_title,
    description: video.description,
    thumbnail_url: video.thumbnail_url,
    video_url: `https://www.youtube.com/watch?v=${video.video_id}`,
    published_at: video.published_at,
    view_count: video.view_count,
    duration: video.duration,
    duration_seconds: video.duration_seconds,
    like_count: video.like_count,
    comment_count: video.comment_count,
    engagement_rate: video.engagement_rate,
    channel_subscriber_count: video.channel_subscriber_count,
    match_score,
    context_score: match_score,
    placement_score: Math.max(placement.placement_score, tier1Score),
    transcript_topics: [transcript.primary_topic, ...transcript.secondary_topics],
    transcript_sentiment: transcript.sentiment,
    intent: transcript.purchase_intent,
    suitability: {
      suitability_score: match_score,
      suitability_label: match_score >= 70 ? "Strong" : match_score >= 50 ? "Moderate" : "Weak",
      mindset_score: match_score,
      why_suited: [
        video.placement_rationale ?? "Passed tier-2 transcript and comment analysis",
      ],
      topics_matched: transcript.secondary_topics.slice(0, 4),
      audience_alignment: input.contextAnalysis.target_audience,
      intent_signal: transcript.purchase_intent,
      recommended_ad_format: "Skippable In-Stream",
      best_timing: "Weekday 7-10 PM IST",
      timing_rationale: "Based on Indian viewing patterns",
      ad_duration_recommendation: "30s skippable",
      placement_moment: "Pre-roll at video start",
      risks: [],
    },
    search_query_matched: video.search_query_matched,
    search_bucket: video.search_bucket,
    discovery_score: video.discovery_score,
    transcript_source: transcript.transcript_source,
    comments,
    placement_breakdown: placement,
    audience_match_score: 55,
    ai_slop_flag: comments.ai_slop_likelihood !== "low",
    placement_archetype: video.placement_archetype,
    conquest_target: video.conquest_target,
    discovery_lane: video.discovery_lane,
    placement_rationale: video.placement_rationale,
    why_not_keyword_match: video.why_not_keyword_match,
    tier_reached: "description",
  };
}

export async function runDiscoveryPipeline(
  input: DiscoveryPipelineInput,
  onEvent?: SSESend
): Promise<{ campaign_id: string; results: EnrichedVideoResult[] }> {
  const campaignId = input.campaignId ?? uuidv4();
  const contextText = buildContextText(input.contextAnalysis);
  const tierLimits = getTierLimits();
  const maxSearch = input.campaignConfig.videos_to_search;

  const { lanes, planned } = planFullDiscoveryQueries(
    input.contextAnalysis,
    input.campaignConfig,
    input.queries,
    getMaxPlannedQueries()
  );

  onEvent?.("pipeline_start", {
    queries: planned.map((p) => p.query),
    lanes: lanes.map((l) => ({
      archetype: l.archetype,
      query_count: l.queries.length,
      channel_targets: l.channel_targets,
      priority: l.priority,
    })),
    campaign_id: campaignId,
  });

  const conquestLane = lanes.find((l) => l.archetype === "conquest");
  const keywordBudget = Math.round(maxSearch * 0.65);
  const channelBudget = getConquestChannelBudget(maxSearch);

  let allCandidates: YouTubeVideo[] = [];

  if (conquestLane) {
    onEvent?.("lane_start", {
      archetype: "conquest",
      label: "Conquest lane — competitor channel uploads",
    });

    const channelVideos = await discoverConquestChannelVideos(
      conquestLane,
      {
        maxVideosPerChannel: Math.ceil(channelBudget / Math.max(conquestLane.channel_targets.length, 1)),
        maxChannels: conquestLane.channel_targets.length,
        regionCode: input.campaignConfig.region_code ?? "IN",
      },
      {
        onChannelStart: (target) => {
          onEvent?.("channel_start", { target, lane: "conquest" });
        },
        onChannelResolved: (target, channelTitle, channelId) => {
          onEvent?.("channel_resolved", { target, channelTitle, channelId });
        },
        onVideoFound: (video, target) => {
          onEvent?.("video_found", { video, query: `channel:${target}`, lane: "conquest" });
        },
        onChannelError: (target, message) => {
          onEvent?.("search_error", { query: target, strategy: "channel", message });
        },
      }
    );

    allCandidates.push(...channelVideos.slice(0, channelBudget));
    onEvent?.("lane_complete", {
      archetype: "conquest",
      found: channelVideos.length,
      source: "channel_uploads",
    });
  }

  for (const lane of lanes) {
    onEvent?.("lane_start", {
      archetype: lane.archetype,
      label: `${lane.archetype} lane — keyword search`,
      query_count: lane.queries.length,
    });

    const laneQueries = planned.filter((p) => {
      const bucketToArchetype: Record<string, string> = {
        competitor: "conquest",
        comparisons: "comparison",
        intent: "intent",
        mindset: "adjacent",
        persona: "persona",
        brand: "brand",
      };
      return bucketToArchetype[p.bucket ?? ""] === lane.archetype;
    });

    if (laneQueries.length === 0) continue;

    const laneMax = Math.max(3, Math.round((keywordBudget * lane.budget_share) / lanes.length));

    const { videos } = await discoverYouTubeVideos(
      laneQueries.slice(0, Math.ceil(laneMax / 2)),
      {
        maxResults: laneMax,
        regionCode: input.campaignConfig.region_code ?? "IN",
        campaignContextText: contextText,
        filters: {
          relevanceLanguage: deriveRelevanceLanguage(input.campaignConfig.market),
          excludeShorts: input.campaignConfig.goal !== "Awareness",
        },
      },
      {
        onQueryStart: (query, bucket) => {
          onEvent?.("query_start", { query, bucket, lane: lane.archetype });
        },
        onVideoFound: (video) => {
          onEvent?.("video_found", {
            video: tagLaneOnVideos([video], lane)[0],
            query: video.search_query_matched ?? "",
            lane: lane.archetype,
          });
        },
        onQueryDone: (query, found) => {
          onEvent?.("query_done", { query, found, lane: lane.archetype });
        },
        onSearchError: (query, strategy, message) => {
          onEvent?.("search_error", { query, strategy, message, lane: lane.archetype });
        },
      }
    );

    allCandidates.push(...tagLaneOnVideos(videos, lane));
    onEvent?.("lane_complete", {
      archetype: lane.archetype,
      found: videos.length,
      source: "keyword",
    });
  }

  allCandidates = dedupeVideos(allCandidates);
  const queries_used = [...new Set(planned.map((p) => p.query))];

  onEvent?.("discovery_complete", { total: allCandidates.length });

  // T0: metadata + archetype classifier
  const classifierCtx = {
    entityName: input.contextAnalysis.entity_name,
    competitors: input.contextAnalysis.competitors,
    category: input.contextAnalysis.category,
    negativeSignals: input.contextAnalysis.placement_strategy?.negative_signals,
  };

  let tier0 = batchClassifyVideos(allCandidates, classifierCtx);
  tier0 = filterMisclassifiedConquest(tier0, input.contextAnalysis.competitors);
  tier0.sort((a, b) => (b.discovery_score ?? 0) - (a.discovery_score ?? 0));

  onEvent?.("tier_complete", {
    tier: "T0",
    total: tier0.length,
    passed: Math.min(tier0.length, tierLimits.tier1),
  });

  const tier1Candidates = tier0.slice(0, tierLimits.tier1);

  // T1: description-only scoring
  const tier1Scored: Array<{ video: YouTubeVideo; tier1Score: number }> = [];

  await runPool(tier1Candidates, ENRICH_CONCURRENCY, async (video, index) => {
    onEvent?.("video_enriching", {
      video_id: video.video_id,
      title: video.title,
      index: index + 1,
      total: tier1Candidates.length,
      tier: "T1",
    });

    try {
      const tier1 = await scoreTier1Description(
        video,
        contextText,
        input.contextAnalysis.entity_name,
        input.campaignConfig.goal,
        video.placement_archetype
      );
      tier1Scored.push({ video: { ...video, tier_reached: "description" }, tier1Score: tier1.tier_score });
    } catch {
      tier1Scored.push({ video, tier1Score: video.discovery_score ?? 40 });
    }
  });

  tier1Scored.sort((a, b) => b.tier1Score - a.tier1Score);
  const tier2Candidates = tier1Scored.slice(0, tierLimits.tier2);

  onEvent?.("tier_complete", {
    tier: "T1",
    total: tier1Scored.length,
    passed: tier2Candidates.length,
  });

  // T2: transcript + comments + safety
  const tier2Passed: Array<{
    video: YouTubeVideo;
    tier2: Tier2Bundle;
    tier1Score: number;
  }> = [];

  await runPool(tier2Candidates, ENRICH_CONCURRENCY, async ({ video, tier1Score }, index) => {
    onEvent?.("video_enriching", {
      video_id: video.video_id,
      title: video.title,
      index: index + 1,
      total: tier2Candidates.length,
      tier: "T2",
    });

    try {
      const tier2 = await enrichTier2(video, input, contextText);
      if (!tier2) {
        onEvent?.("video_rejected", {
          video_id: video.video_id,
          title: video.title,
          reason: "Failed brand safety at tier 2",
        });
        return;
      }
      tier2Passed.push({ video, tier2, tier1Score });
    } catch (err) {
      onEvent?.("video_rejected", {
        video_id: video.video_id,
        title: video.title,
        reason: err instanceof Error ? err.message : "Tier 2 enrichment failed",
      });
    }
  });

  onEvent?.("tier_complete", {
    tier: "T2",
    total: tier2Candidates.length,
    passed: tier2Passed.length,
  });

  // T3: full enrichment with frames for top videos_to_analyze
  const tier3Candidates = tier2Passed.slice(0, input.campaignConfig.videos_to_analyze);
  const results: EnrichedVideoResult[] = [];

  await runPool(tier3Candidates, ENRICH_CONCURRENCY, async ({ video, tier2, tier1Score }, index) => {
    onEvent?.("video_enriching", {
      video_id: video.video_id,
      title: video.title,
      index: index + 1,
      total: tier3Candidates.length,
      tier: "T3",
    });

    try {
      const enriched = await enrichTier3Full(video, input, contextText, tier2);
      if (!enriched) {
        const fallback = buildTier2Result(video, input, tier2, tier1Score);
        if (fallback.placement_score >= 40) {
          results.push(fallback);
          onEvent?.("video_scored", { result: fallback });
        } else {
          onEvent?.("video_rejected", {
            video_id: video.video_id,
            title: video.title,
            reason: "Failed quality, safety, or relevance thresholds",
          });
        }
        return;
      }
      results.push(enriched);
      onEvent?.("video_scored", { result: enriched });
    } catch (err) {
      onEvent?.("video_rejected", {
        video_id: video.video_id,
        title: video.title,
        reason: err instanceof Error ? err.message : "Tier 3 enrichment failed",
      });
    }
  });

  results.sort((a, b) => b.placement_score - a.placement_score);

  await saveDiscoveryCampaign({
    campaign_id: campaignId,
    campaign_name:
      input.campaignName ??
      input.contextAnalysis.entity_name ??
      "Untitled Campaign",
    context: input.contextAnalysis,
    config: input.campaignConfig,
    results,
    queries_used,
    created_at: new Date().toISOString(),
    ad_schedule: input.adSchedule,
    knowledge_base_id: input.knowledgeBaseId,
    raw_input: input.rawInput,
    status: "completed",
  });

  onEvent?.("pipeline_complete", { campaign_id: campaignId, results });

  return { campaign_id: campaignId, results };
}
