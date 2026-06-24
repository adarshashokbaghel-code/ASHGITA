import type { ScoreBreakdown } from "@/lib/types/campaign";
import type { CommentAnalysis, FrameAnalysis, TranscriptResult } from "@/lib/types/campaign";
import type { CampaignConfig, PlacementArchetype, SuitabilityAnalysis } from "@/lib/types/context";

export interface ScoreInput {
  contextMatch: number;
  audienceMatch: number;
  intentMatch: number;
  brandSafety: number;
  performancePrediction: number;
}

export interface PlacementScoreInput {
  contextMatch: number;
  suitabilityScore: number;
  mindsetScore: number;
  audienceMatch: number;
  intentMatch: number;
  sentimentMatch: number;
  engagementQuality: number;
  brandSafety: number;
  aiSlopLikelihood: "low" | "medium" | "high";
  campaignGoal?: CampaignConfig["goal"];
  placementArchetype?: PlacementArchetype;
  conquestTarget?: string;
  competitorMentions?: string[];
  entityName?: string;
}

const WEIGHTS = {
  contextMatch: 0.35,
  audienceMatch: 0.25,
  intentMatch: 0.2,
  brandSafety: 0.1,
  performancePrediction: 0.1,
} as const;

const PLACEMENT_WEIGHTS = {
  contextMatch: 0.18,
  suitabilityMindset: 0.14,
  audienceMatch: 0.11,
  intentMatch: 0.11,
  sentimentMatch: 0.08,
  engagementQuality: 0.07,
  brandSafety: 0.07,
  archetypeFit: 0.14,
  conquestBonus: 0.09,
  aiSlopPenalty: 0.05,
} as const;

const GOAL_ARCHETYPE_WEIGHTS: Record<
  CampaignConfig["goal"],
  Record<PlacementArchetype, number>
> = {
  Enrollment: {
    intent: 100,
    comparison: 95,
    conquest: 90,
    persona: 70,
    adjacent: 65,
    brand: 60,
  },
  Sales: {
    intent: 100,
    conquest: 95,
    comparison: 90,
    brand: 70,
    persona: 60,
    adjacent: 55,
  },
  "Lead Generation": {
    intent: 100,
    comparison: 90,
    conquest: 85,
    persona: 70,
    adjacent: 65,
    brand: 60,
  },
  Consideration: {
    comparison: 100,
    intent: 95,
    conquest: 85,
    brand: 75,
    persona: 65,
    adjacent: 60,
  },
  Awareness: {
    persona: 100,
    adjacent: 95,
    brand: 80,
    intent: 60,
    comparison: 55,
    conquest: 50,
  },
};

export interface PlacementScoreBreakdown extends ScoreBreakdown {
  suitability_mindset: number;
  sentiment_score: number;
  engagement_quality: number;
  ai_slop_penalty: number;
  placement_score: number;
  archetype_fit?: number;
  conquest_bonus?: number;
}

export function archetypeFitScore(
  archetype: PlacementArchetype | undefined,
  goal: CampaignConfig["goal"] = "Lead Generation"
): number {
  if (!archetype) return 50;
  return GOAL_ARCHETYPE_WEIGHTS[goal][archetype] ?? 50;
}

export function computeConquestBonus(input: {
  archetype?: PlacementArchetype;
  conquestTarget?: string;
  competitorMentions?: string[];
  entityName?: string;
  comments?: CommentAnalysis;
}): number {
  if (input.archetype !== "conquest" && !input.conquestTarget) return 0;

  let bonus = 15;
  if (input.conquestTarget) bonus += 10;
  if (input.competitorMentions && input.competitorMentions.length > 0) {
    bonus += Math.min(15, input.competitorMentions.length * 5);
  }
  if (
    input.comments?.top_themes.some((t) =>
      /alternative|better|worth|recommend|switch/i.test(t)
    )
  ) {
    bonus += 10;
  }
  if (
    input.entityName &&
    input.competitorMentions?.some(
      (m) => m.toLowerCase() !== input.entityName!.toLowerCase()
    )
  ) {
    bonus += 5;
  }

  return Math.min(100, bonus);
}

export function computeComparisonBonus(archetype?: PlacementArchetype): number {
  if (archetype !== "comparison") return 0;
  return 20;
}

export function calculateScore(input: ScoreInput): ScoreBreakdown {
  const video_score = Math.round(
    input.contextMatch * WEIGHTS.contextMatch +
      input.audienceMatch * WEIGHTS.audienceMatch +
      input.intentMatch * WEIGHTS.intentMatch +
      input.brandSafety * WEIGHTS.brandSafety +
      input.performancePrediction * WEIGHTS.performancePrediction
  );

  return {
    context_match: input.contextMatch,
    audience_match: input.audienceMatch,
    intent_match: input.intentMatch,
    brand_safety: input.brandSafety,
    performance_prediction: input.performancePrediction,
    video_score,
  };
}

export function calculatePlacementScore(
  input: PlacementScoreInput
): PlacementScoreBreakdown {
  const slopPenalty =
    input.aiSlopLikelihood === "high" ? 30 : input.aiSlopLikelihood === "medium" ? 15 : 0;

  const suitabilityMindset = Math.round(
    (input.suitabilityScore + input.mindsetScore) / 2
  );

  const goal = input.campaignGoal ?? "Lead Generation";
  const archetypeFit = archetypeFitScore(input.placementArchetype, goal);
  const conquestBonus = computeConquestBonus({
    archetype: input.placementArchetype,
    conquestTarget: input.conquestTarget,
    competitorMentions: input.competitorMentions,
    entityName: input.entityName,
  });
  const comparisonBonus = computeComparisonBonus(input.placementArchetype);
  const strategicBonus = Math.max(conquestBonus, comparisonBonus);

  const raw =
    input.contextMatch * PLACEMENT_WEIGHTS.contextMatch +
    suitabilityMindset * PLACEMENT_WEIGHTS.suitabilityMindset +
    input.audienceMatch * PLACEMENT_WEIGHTS.audienceMatch +
    input.intentMatch * PLACEMENT_WEIGHTS.intentMatch +
    input.sentimentMatch * PLACEMENT_WEIGHTS.sentimentMatch +
    input.engagementQuality * PLACEMENT_WEIGHTS.engagementQuality +
    input.brandSafety * PLACEMENT_WEIGHTS.brandSafety +
    archetypeFit * PLACEMENT_WEIGHTS.archetypeFit +
    strategicBonus * PLACEMENT_WEIGHTS.conquestBonus -
    slopPenalty * PLACEMENT_WEIGHTS.aiSlopPenalty;

  const placement_score = Math.round(Math.max(0, Math.min(100, raw)));

  return {
    context_match: input.contextMatch,
    audience_match: input.audienceMatch,
    intent_match: input.intentMatch,
    brand_safety: input.brandSafety,
    performance_prediction: input.engagementQuality,
    video_score: placement_score,
    suitability_mindset: suitabilityMindset,
    sentiment_score: input.sentimentMatch,
    engagement_quality: input.engagementQuality,
    ai_slop_penalty: slopPenalty,
    placement_score,
    archetype_fit: archetypeFit,
    conquest_bonus: strategicBonus,
  };
}

export function intentToScore(intent: "Awareness" | "Consideration" | "Purchase"): number {
  switch (intent) {
    case "Purchase":
      return 95;
    case "Consideration":
      return 75;
    case "Awareness":
      return 50;
  }
}

export function purchaseIntentToScore(intent: "Low" | "Medium" | "High"): number {
  switch (intent) {
    case "High":
      return 90;
    case "Medium":
      return 65;
    case "Low":
      return 40;
  }
}

export function engagementToScore(rate?: number, channelSubs?: number): number {
  const engagement = rate !== undefined ? Math.min(rate * 500, 1) * 70 : 35;
  const authority = channelSubs
    ? Math.min(Math.log10(Math.max(channelSubs, 1)) * 15, 30)
    : 15;
  return Math.round(engagement + authority);
}

export function combinedIntentScore(
  transcript: TranscriptResult,
  comments: CommentAnalysis
): number {
  const t = purchaseIntentToScore(transcript.purchase_intent);
  const c = purchaseIntentToScore(comments.purchase_intent);
  return Math.round(t * 0.6 + c * 0.4);
}

export function transcriptSentimentToScore(
  sentiment: TranscriptResult["sentiment"]
): number {
  switch (sentiment) {
    case "Positive":
      return 90;
    case "Neutral":
      return 65;
    case "Negative":
      return 30;
  }
}

export function commentSentimentToScore(
  sentiment: CommentAnalysis["sentiment"]
): number {
  switch (sentiment) {
    case "Positive":
      return 90;
    case "Mixed":
      return 55;
    case "Neutral":
      return 65;
    case "Negative":
      return 30;
  }
}

export function combinedSentimentScore(
  transcript: TranscriptResult,
  comments: CommentAnalysis
): number {
  const t = transcriptSentimentToScore(transcript.sentiment);
  const c = commentSentimentToScore(comments.sentiment);
  return Math.round(t * 0.55 + c * 0.45);
}

export function combinedSlopLikelihood(
  frames: FrameAnalysis,
  comments: CommentAnalysis
): "low" | "medium" | "high" {
  const scores = { low: 0, medium: 1, high: 2 };
  const avg = (scores[frames.ai_slop_likelihood] + scores[comments.ai_slop_likelihood]) / 2;
  if (avg >= 1.5) return "high";
  if (avg >= 0.75) return "medium";
  return "low";
}

export function shouldRejectPlacement(input: {
  brandSafe: boolean;
  suitabilityLabel: SuitabilityAnalysis["suitability_label"];
  aiSlop: "low" | "medium" | "high";
  placementScore: number;
}): string | null {
  if (!input.brandSafe) return "Failed brand safety check";
  if (input.suitabilityLabel === "Weak") return "Weak suitability fit";
  if (input.aiSlop === "high") return "High AI slop likelihood";
  if (input.placementScore < 40) return "Placement score below threshold";
  return null;
}
