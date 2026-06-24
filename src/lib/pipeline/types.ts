import type {
  CommentAnalysis,
  FrameAnalysis,
  TranscriptResult,
  YouTubeVideo,
} from "@/lib/types/campaign";
import type {
  CampaignConfig,
  ContextAnalysis,
  EnrichedVideoResult,
  SuitabilityAnalysis,
} from "@/lib/types/context";
import type { PlacementScoreBreakdown } from "@/lib/scoring/engine";
import type { AudienceProfile } from "@/lib/services/audience-inference";

export interface DiscoveryPipelineInput {
  contextAnalysis: ContextAnalysis;
  campaignConfig: CampaignConfig;
  queries?: string[];
  campaignId?: string;
  campaignName?: string;
  adSchedule?: import("@/lib/types/context").AdScheduleRecommendation;
  knowledgeBaseId?: string;
  rawInput?: {
    raw_text?: string;
    website_url?: string;
    input_type?: string;
  };
}

export type DiscoveryEvent =
  | { type: "pipeline_start"; queries: string[]; lanes?: unknown[] }
  | { type: "lane_start"; archetype: string; label: string; query_count?: number }
  | { type: "lane_complete"; archetype: string; found: number; source: string }
  | { type: "channel_start"; target: string; lane: string }
  | { type: "channel_resolved"; target: string; channelTitle: string; channelId: string }
  | { type: "tier_complete"; tier: string; total: number; passed: number }
  | { type: "query_start"; query: string; bucket: string; lane?: string }
  | { type: "query_done"; query: string; found: number; lane?: string }
  | { type: "search_error"; query: string; strategy: string; message: string; lane?: string }
  | { type: "video_found"; video: YouTubeVideo; query: string; lane?: string }
  | { type: "discovery_complete"; total: number }
  | { type: "video_enriching"; video_id: string; title: string; index: number; total: number; tier?: string }
  | { type: "video_scored"; result: EnrichedVideoResult }
  | { type: "video_rejected"; video_id: string; title: string; reason: string }
  | { type: "pipeline_complete"; campaign_id: string; results: EnrichedVideoResult[] }
  | { type: "error"; message: string };

export interface VideoEnrichmentBundle {
  transcript: TranscriptResult;
  comments: CommentAnalysis;
  frames: FrameAnalysis;
  audience: AudienceProfile;
  match_score: number;
  suitability: SuitabilityAnalysis;
  brand_safe: boolean;
  placement: PlacementScoreBreakdown;
}

export interface DiscoveryCampaignRecord {
  campaign_id: string;
  context: ContextAnalysis;
  config: CampaignConfig;
  results: EnrichedVideoResult[];
  queries_used: string[];
  created_at: string;
}
