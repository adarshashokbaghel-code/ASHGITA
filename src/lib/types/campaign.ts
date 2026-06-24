import { z } from "zod";

export const campaignGoalSchema = z.enum([
  "Sales",
  "Awareness",
  "Consideration",
]);

export const productInputSchema = z.object({
  product_name: z.string().min(1),
  category: z.string().min(1),
  description: z.string().min(1),
  price_range: z.string().min(1),
  website_url: z.string().url().optional().or(z.literal("")),
});

export const campaignGoalInputSchema = z.object({
  goal: campaignGoalSchema,
  market: z.string().min(1),
  budget: z.number().positive(),
});

export const targetAudienceSchema = z.object({
  age: z.string().min(1),
  gender: z.string().min(1),
  interests: z.array(z.string()).min(1),
});

export const campaignInputSchema = z.object({
  product: productInputSchema,
  goal: campaignGoalInputSchema,
  audience: targetAudienceSchema,
});

export const productAnalysisSchema = z.object({
  category: z.string(),
  audience: z.string(),
  pain_points: z.array(z.string()),
  use_cases: z.array(z.string()),
  competitors: z.array(z.string()),
  keywords: z.array(z.string()),
  intent: z.enum(["Low", "Medium", "High"]),
});

export const personaSchema = z.object({
  name: z.string(),
  description: z.string(),
  interests: z.array(z.string()),
  search_behavior: z.string(),
  purchase_triggers: z.array(z.string()),
});

export const youtubeVideoSchema = z.object({
  video_id: z.string(),
  title: z.string(),
  channel_id: z.string(),
  channel_title: z.string(),
  description: z.string().optional(),
  published_at: z.string().optional(),
  thumbnail_url: z.string().optional(),
  view_count: z.number().optional(),
  duration: z.string().optional(),
  like_count: z.number().optional(),
  comment_count: z.number().optional(),
  engagement_rate: z.number().optional(),
  category_id: z.string().optional(),
  category_name: z.string().optional(),
  channel_subscriber_count: z.number().optional(),
  channel_video_count: z.number().optional(),
  duration_seconds: z.number().optional(),
  language: z.string().optional(),
  tags: z.array(z.string()).optional(),
  search_query_matched: z.string().optional(),
  search_strategy: z.string().optional(),
  search_bucket: z.string().optional(),
  discovery_score: z.number().optional(),
  placement_archetype: z
    .enum(["conquest", "comparison", "intent", "adjacent", "persona", "brand"])
    .optional(),
  conquest_target: z.string().optional(),
  discovery_lane: z.string().optional(),
  placement_rationale: z.string().optional(),
  why_not_keyword_match: z.string().optional(),
  tier_reached: z.enum(["metadata", "description", "full"]).optional(),
});

export const transcriptSourceSchema = z.enum([
  "scraped",
  "captions",
  "description_fallback",
]);

export const transcriptAnalysisSchema = z.object({
  primary_topic: z.string(),
  secondary_topics: z.array(z.string()),
  sentiment: z.enum(["Positive", "Neutral", "Negative"]),
  purchase_intent: z.enum(["Low", "Medium", "High"]),
  audience_type: z.string(),
  brands_mentioned: z.array(z.string()),
  keywords: z.array(z.string()),
});

export const transcriptResultSchema = transcriptAnalysisSchema.extend({
  transcript_source: transcriptSourceSchema,
  raw_excerpt: z.string().optional(),
  confidence: z.enum(["high", "medium", "low"]),
});

export const commentAnalysisSchema = z.object({
  sentiment: z.enum(["Positive", "Neutral", "Negative", "Mixed"]),
  purchase_intent: z.enum(["Low", "Medium", "High"]),
  audience_age_signals: z.array(z.string()),
  competitor_mentions: z.array(z.string()),
  ai_slop_likelihood: z.enum(["low", "medium", "high"]),
  top_themes: z.array(z.string()),
  sample_size: z.number(),
});

export const placementMomentSchema = z.object({
  timestamp_sec: z.number(),
  label: z.string(),
  rationale: z.string(),
});

export const frameAnalysisSchema = z.object({
  status: z.enum(["live", "stub", "fallback"]),
  mindset_score: z.number(),
  visual_topics: z.array(z.string()),
  unsafe_visual_flags: z.array(z.string()),
  placement_moments: z.array(placementMomentSchema),
  ai_slop_likelihood: z.enum(["low", "medium", "high"]),
  on_screen_text: z.array(z.string()).optional(),
});

export const contextMatchSchema = z.object({
  match_score: z.number(),
  product_embedding_id: z.string().optional(),
  video_embedding_id: z.string().optional(),
});

export const intentClassificationSchema = z.object({
  status: z.enum(["live", "stub"]),
  intent: z.enum(["Awareness", "Consideration", "Purchase"]),
});

export const brandSafetySchema = z.object({
  status: z.enum(["live", "stub"]),
  safe: z.boolean(),
  flags: z.array(z.string()).optional(),
});

export const videoUnderstandingSchema = z.object({
  status: z.enum(["live", "stub"]),
  objects: z.array(z.string()),
  context: z.string().nullable(),
});

export const audiencePredictionSchema = z.object({
  status: z.enum(["live", "stub"]),
  age: z.string().nullable(),
  interests: z.array(z.string()),
});

export const performancePredictionSchema = z.object({
  status: z.enum(["live", "stub"]),
  estimated_ctr: z.string(),
  estimated_cpa: z.string(),
  estimated_roas: z.string().optional(),
});

export const scoreBreakdownSchema = z.object({
  context_match: z.number(),
  audience_match: z.number(),
  intent_match: z.number(),
  brand_safety: z.number(),
  performance_prediction: z.number(),
  video_score: z.number(),
});

export const placementScoreBreakdownSchema = scoreBreakdownSchema.extend({
  suitability_mindset: z.number(),
  sentiment_score: z.number(),
  engagement_quality: z.number(),
  ai_slop_penalty: z.number(),
  placement_score: z.number(),
  archetype_fit: z.number().optional(),
  conquest_bonus: z.number().optional(),
});

export const channelRecommendationSchema = z.object({
  channel_id: z.string(),
  channel_title: z.string(),
  score: z.number(),
  video_count: z.number(),
  estimated_ctr: z.string(),
  estimated_roas: z.string(),
});

export const videoRecommendationSchema = z.object({
  video_id: z.string(),
  title: z.string(),
  channel_title: z.string(),
  channel_id: z.string(),
  score: z.number(),
  match_score: z.number(),
  estimated_ctr: z.string(),
  estimated_cpa: z.string(),
  intent: z.string(),
  thumbnail_url: z.string().optional(),
});

export const moduleNameSchema = z.enum([
  "product_understanding",
  "audience_intelligence",
  "youtube_discovery",
  "transcript_intelligence",
  "video_understanding",
  "audience_prediction",
  "context_matching",
  "intent_engine",
  "brand_safety",
  "scoring_engine",
  "performance_prediction",
  "recommendation_engine",
]);

export const campaignAnalysisResponseSchema = z.object({
  campaign_id: z.string(),
  product_analysis: productAnalysisSchema,
  personas: z.array(personaSchema),
  recommended_channels: z.array(channelRecommendationSchema),
  recommended_videos: z.array(videoRecommendationSchema),
  best_ad_format: z.string(),
  estimated_ctr: z.string(),
  estimated_cpa: z.string(),
  confidence_score: z.number(),
  module_status: z.record(moduleNameSchema, z.enum(["live", "stub"])),
  score_breakdowns: z.array(scoreBreakdownSchema).optional(),
});

export type CampaignInput = z.infer<typeof campaignInputSchema>;
export type ProductInput = z.infer<typeof productInputSchema>;
export type CampaignGoalInput = z.infer<typeof campaignGoalInputSchema>;
export type TargetAudience = z.infer<typeof targetAudienceSchema>;
export type ProductAnalysis = z.infer<typeof productAnalysisSchema>;
export type Persona = z.infer<typeof personaSchema>;
export type YouTubeVideo = z.infer<typeof youtubeVideoSchema>;
export type TranscriptAnalysis = z.infer<typeof transcriptAnalysisSchema>;
export type TranscriptResult = z.infer<typeof transcriptResultSchema>;
export type CommentAnalysis = z.infer<typeof commentAnalysisSchema>;
export type FrameAnalysis = z.infer<typeof frameAnalysisSchema>;
export type PlacementMoment = z.infer<typeof placementMomentSchema>;
export type PlacementScoreBreakdown = z.infer<typeof placementScoreBreakdownSchema>;
export type ContextMatch = z.infer<typeof contextMatchSchema>;
export type IntentClassification = z.infer<typeof intentClassificationSchema>;
export type BrandSafety = z.infer<typeof brandSafetySchema>;
export type VideoUnderstanding = z.infer<typeof videoUnderstandingSchema>;
export type AudiencePrediction = z.infer<typeof audiencePredictionSchema>;
export type PerformancePrediction = z.infer<typeof performancePredictionSchema>;
export type ScoreBreakdown = z.infer<typeof scoreBreakdownSchema>;
export type ChannelRecommendation = z.infer<typeof channelRecommendationSchema>;
export type VideoRecommendation = z.infer<typeof videoRecommendationSchema>;
export type ModuleName = z.infer<typeof moduleNameSchema>;
export type CampaignAnalysisResponse = z.infer<
  typeof campaignAnalysisResponseSchema
>;

export const DEFAULT_MODULE_STATUS: Record<ModuleName, "live" | "stub"> = {
  product_understanding: "live",
  audience_intelligence: "live",
  youtube_discovery: "live",
  transcript_intelligence: "live",
  video_understanding: "live",
  audience_prediction: "live",
  context_matching: "live",
  intent_engine: "stub",
  brand_safety: "stub",
  scoring_engine: "live",
  performance_prediction: "stub",
  recommendation_engine: "live",
};
