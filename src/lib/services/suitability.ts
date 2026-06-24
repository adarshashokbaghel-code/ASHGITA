import { chatJSON } from "@/lib/openai/client";
import { SUITABILITY_PROMPT } from "@/lib/openai/prompts";
import type { ContextAnalysis, SuitabilityAnalysis } from "@/lib/types/context";
import type { TranscriptAnalysis, YouTubeVideo } from "@/lib/types/campaign";

export async function analyzeSuitability(
  context: ContextAnalysis,
  video: YouTubeVideo,
  transcript: TranscriptAnalysis,
  matchScore: number,
  campaignGoal: string
): Promise<SuitabilityAnalysis> {
  const userPrompt = JSON.stringify({
    campaign_context: {
      entity_name: context.entity_name,
      entity_type: context.entity_type,
      summary: context.summary,
      target_audience: context.target_audience,
      goal: campaignGoal,
    },
    video: {
      title: video.title,
      channel: video.channel_title,
      description: video.description?.slice(0, 500),
      view_count: video.view_count,
      published_at: video.published_at,
      duration: (video as YouTubeVideo & { duration?: string }).duration,
    },
    transcript_analysis: transcript,
    context_match_score: matchScore,
  });

  const result = await chatJSON<SuitabilityAnalysis>(
    SUITABILITY_PROMPT,
    userPrompt
  );

  return {
    suitability_score: result.suitability_score ?? matchScore,
    suitability_label: result.suitability_label ?? scoreToLabel(matchScore),
    mindset_score: result.mindset_score ?? matchScore,
    why_suited: result.why_suited ?? [],
    topics_matched: result.topics_matched ?? transcript.secondary_topics,
    audience_alignment: result.audience_alignment ?? context.target_audience,
    intent_signal: result.intent_signal ?? transcript.purchase_intent,
    recommended_ad_format: result.recommended_ad_format ?? "Skippable In-Stream",
    best_timing: result.best_timing ?? "Weekday 7-10 PM IST",
    timing_rationale: result.timing_rationale ?? "Based on Indian viewing patterns for this content category.",
    ad_duration_recommendation: result.ad_duration_recommendation ?? "30s skippable",
    placement_moment: result.placement_moment ?? "Pre-roll at video start",
    risks: result.risks ?? [],
  };
}

function scoreToLabel(score: number): SuitabilityAnalysis["suitability_label"] {
  if (score >= 85) return "Excellent";
  if (score >= 70) return "Strong";
  if (score >= 50) return "Moderate";
  return "Weak";
}
