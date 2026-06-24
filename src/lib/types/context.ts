import { z } from "zod";

/** LLMs sometimes return a string instead of string[] for list fields. */
function normalizeToStringArray(val: unknown): string[] {
  if (val === undefined || val === null) return [];
  if (Array.isArray(val)) {
    return val.map(String).map((s) => s.trim()).filter(Boolean);
  }
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
      try {
        const parsed = JSON.parse(trimmed) as unknown;
        if (Array.isArray(parsed)) {
          return parsed.map(String).map((s) => s.trim()).filter(Boolean);
        }
      } catch {
        /* fall through */
      }
    }
    return trimmed
      .split(/\n|;|,|\|/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

const stringArraySchema = z.preprocess(
  (val) => normalizeToStringArray(val),
  z.array(z.string())
);

const optionalStringArraySchema = z.preprocess((val) => {
  if (val === undefined || val === null || val === "") return undefined;
  const arr = normalizeToStringArray(val);
  return arr.length > 0 ? arr : undefined;
}, z.array(z.string()).optional());

/** LLMs often return null instead of omitting optional string fields. */
const optionalStringSchema = z.preprocess(
  (val) => (val === null || val === undefined || val === "" ? undefined : String(val)),
  z.string().optional()
);

export const contextInputTypeSchema = z.enum([
  "description",
  "website",
  "document",
  "mixed",
]);

export const rawContextInputSchema = z.object({
  raw_text: z.string().optional(),
  website_url: z.string().optional(),
  input_type: contextInputTypeSchema,
}).refine(
  (data) => (data.raw_text && data.raw_text.trim().length > 20) || (data.website_url && data.website_url.trim().length > 0),
  { message: "Provide at least a description (20+ chars) or a website URL" }
);

export const productDetailsSchema = z.object({
  brand_name: z.preprocess(
    (val) => (val === null || val === undefined ? "" : String(val)),
    z.string()
  ),
  tagline: optionalStringSchema,
  full_description: z.preprocess(
    (val) => (val === null || val === undefined ? "" : String(val)),
    z.string()
  ),
  offerings: stringArraySchema,
  features: stringArraySchema,
  pricing: optionalStringSchema,
  pricing_plans: z.preprocess(
    (val) => (val === null || val === undefined ? undefined : val),
    z.array(z.object({ name: z.string(), price: z.string() })).optional()
  ),
  target_customers: stringArraySchema,
  geographies: stringArraySchema,
  differentiators: stringArraySchema,
  ctas: stringArraySchema,
  social_proof: optionalStringArraySchema,
});

export const scrapedSourceSchema = z.object({
  url: z.string(),
  title: z.string(),
  char_count: z.number(),
});

export const structuredSearchQueriesSchema = z.object({
  reviews: optionalStringArraySchema,
  comparisons: optionalStringArraySchema,
  tutorials: optionalStringArraySchema,
  competitor: optionalStringArraySchema,
  persona: optionalStringArraySchema,
});

export const placementArchetypeSchema = z.enum([
  "conquest",
  "comparison",
  "intent",
  "adjacent",
  "persona",
  "brand",
]);

export const placementStrategySchema = z.object({
  conquest_targets: stringArraySchema,
  comparison_pairs: z.preprocess(
    (val) => {
      if (!Array.isArray(val)) return [];
      return val
        .filter((item) => Array.isArray(item) && item.length >= 2)
        .map((pair) => [String(pair[0]).trim(), String(pair[1]).trim()])
        .filter(([a, b]) => a && b);
    },
    z.array(z.tuple([z.string(), z.string()]))
  ),
  adjacent_topics: stringArraySchema,
  intent_moments: stringArraySchema,
  persona_content: stringArraySchema,
  negative_signals: stringArraySchema.optional(),
});

export const contextAnalysisSchema = z.object({
  entity_name: z.string(),
  entity_type: z.string(),
  industry: z.string(),
  category: z.string(),
  summary: z.string(),
  target_audience: z.string(),
  campaign_objectives: stringArraySchema,
  pain_points: stringArraySchema,
  value_propositions: stringArraySchema,
  competitors: stringArraySchema,
  keywords: stringArraySchema,
  youtube_search_queries: z.union([
    stringArraySchema,
    structuredSearchQueriesSchema,
  ]),
  suggested_personas: z.array(z.object({
    name: z.string(),
    description: z.string(),
    interests: stringArraySchema,
  })),
  intent_level: z.enum(["Low", "Medium", "High"]),
  product_details: productDetailsSchema,
  scraped_sources: z.array(scrapedSourceSchema),
  mindset_signals: stringArraySchema,
  brand_safety_themes: stringArraySchema,
  placement_strategy: placementStrategySchema.optional(),
});

export const adScheduleRecommendationSchema = z.object({
  primary_dayparts_ist: z.array(z.string()),
  best_days: z.array(z.string()),
  campaign_flight_weeks: z.number(),
  recommended_daily_budget_inr: z.number().optional(),
  primary_ad_format: z.string(),
  secondary_ad_format: z.string().optional(),
  skippable_skip_after_seconds: z.number().optional(),
  recommended_creative_length: z.string(),
  frequency_cap: z.string(),
  optimal_run_duration: z.string(),
  rationale: z.string(),
});

export const campaignConfigSchema = z.object({
  goal: z.enum(["Sales", "Awareness", "Consideration", "Lead Generation", "Enrollment"]),
  market: z.string().min(1),
  budget: z.number().positive(),
  age_range: z.string().min(1),
  gender: z.string().min(1),
  interests: z.array(z.string()).min(1),
  selected_personas: z.array(z.string()).min(1),
  videos_to_search: z.number().min(5).max(100),
  videos_to_analyze: z.number().min(1).max(30),
  region_code: z.string().optional(),
});

export const suitabilityAnalysisSchema = z.object({
  suitability_score: z.number(),
  suitability_label: z.enum(["Excellent", "Strong", "Moderate", "Weak"]),
  mindset_score: z.number().optional(),
  why_suited: z.array(z.string()),
  topics_matched: z.array(z.string()),
  audience_alignment: z.string(),
  intent_signal: z.string(),
  recommended_ad_format: z.string(),
  best_timing: z.string(),
  timing_rationale: z.string(),
  ad_duration_recommendation: z.string().optional(),
  placement_moment: z.string().optional(),
  risks: z.array(z.string()),
});

import {
  commentAnalysisSchema,
  frameAnalysisSchema,
  placementScoreBreakdownSchema,
} from "@/lib/types/campaign";

export const enrichedVideoResultSchema = z.object({
  video_id: z.string(),
  title: z.string(),
  channel_id: z.string(),
  channel_title: z.string(),
  description: z.string().optional(),
  thumbnail_url: z.string().optional(),
  video_url: z.string(),
  published_at: z.string().optional(),
  view_count: z.number().optional(),
  duration: z.string().optional(),
  duration_seconds: z.number().optional(),
  like_count: z.number().optional(),
  comment_count: z.number().optional(),
  engagement_rate: z.number().optional(),
  channel_subscriber_count: z.number().optional(),
  match_score: z.number(),
  context_score: z.number(),
  placement_score: z.number(),
  transcript_topics: z.array(z.string()),
  transcript_sentiment: z.enum(["Positive", "Neutral", "Negative"]).optional(),
  intent: z.string(),
  suitability: suitabilityAnalysisSchema,
  search_query_matched: z.string().optional(),
  search_bucket: z.string().optional(),
  discovery_score: z.number().optional(),
  transcript_source: z.enum(["scraped", "captions", "description_fallback"]).optional(),
  comments: commentAnalysisSchema.optional(),
  frame_analysis: frameAnalysisSchema.optional(),
  placement_breakdown: placementScoreBreakdownSchema.optional(),
  audience_match_score: z.number().optional(),
  ai_slop_flag: z.boolean().optional(),
  placement_archetype: placementArchetypeSchema.optional(),
  conquest_target: z.string().optional(),
  discovery_lane: z.string().optional(),
  placement_rationale: z.string().optional(),
  why_not_keyword_match: z.string().optional(),
  tier_reached: z.enum(["metadata", "description", "full"]).optional(),
});

export type PlacementArchetype = z.infer<typeof placementArchetypeSchema>;
export type PlacementStrategy = z.infer<typeof placementStrategySchema>;
export type StructuredSearchQueries = z.infer<typeof structuredSearchQueriesSchema>;
export type RawContextInput = z.infer<typeof rawContextInputSchema>;
export type ProductDetails = z.infer<typeof productDetailsSchema>;
export type ContextAnalysis = z.infer<typeof contextAnalysisSchema>;
export type AdScheduleRecommendation = z.infer<typeof adScheduleRecommendationSchema>;
export type CampaignConfig = z.infer<typeof campaignConfigSchema>;
export type SuitabilityAnalysis = z.infer<typeof suitabilityAnalysisSchema>;
export type EnrichedVideoResult = z.infer<typeof enrichedVideoResultSchema>;

export type PipelineStepId =
  | "scrape"
  | "extract"
  | "youtube_search"
  | "transcript"
  | "brand_safety"
  | "context_match"
  | "suitability"
  | "frame_analysis"
  | "comments"
  | "complete";

export interface PipelineStepStatus {
  id: PipelineStepId;
  label: string;
  description: string;
  status: "pending" | "running" | "done" | "error";
  detail?: string;
  progress?: number;
}

export interface LiveLogEntry {
  id: string;
  timestamp: number;
  message: string;
  type: "info" | "success" | "error" | "query";
}
