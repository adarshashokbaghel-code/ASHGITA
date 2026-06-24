import { matchContext } from "@/lib/services/match";
import { chatJSON } from "@/lib/openai/client";
import { DESCRIPTION_FALLBACK_PROMPT } from "@/lib/openai/prompts";
import type { TranscriptResult, YouTubeVideo } from "@/lib/types/campaign";
import { archetypeFitScore } from "@/lib/scoring/engine";
import type { CampaignConfig, PlacementArchetype } from "@/lib/types/context";

export interface Tier1Score {
  match_score: number;
  purchase_intent: "Low" | "Medium" | "High";
  primary_topic: string;
  tier_score: number;
}

export async function scoreTier1Description(
  video: YouTubeVideo,
  contextText: string,
  entityName: string,
  goal: CampaignConfig["goal"],
  archetype?: PlacementArchetype
): Promise<Tier1Score> {
  const videoText = [video.title, video.description ?? ""].join(" ");

  const [match, analysis] = await Promise.all([
    matchContext(contextText, videoText, entityName, video.video_id),
    chatJSON<Pick<TranscriptResult, "primary_topic" | "purchase_intent">>(
      DESCRIPTION_FALLBACK_PROMPT,
      JSON.stringify({
        video_id: video.video_id,
        title: video.title,
        description: video.description?.slice(0, 2000) ?? "",
        source: "description_only",
      })
    ).catch(() => ({
      primary_topic: video.title,
      purchase_intent: "Medium" as const,
    })),
  ]);

  const intentScore =
    analysis.purchase_intent === "High"
      ? 90
      : analysis.purchase_intent === "Medium"
        ? 65
        : 40;

  const archetypeScore = archetypeFitScore(archetype, goal);
  const discoveryPart = video.discovery_score ?? 50;

  const tier_score = Math.round(
    match.match_score * 0.4 +
      intentScore * 0.25 +
      archetypeScore * 0.2 +
      discoveryPart * 0.15
  );

  return {
    match_score: match.match_score,
    purchase_intent: analysis.purchase_intent ?? "Medium",
    primary_topic: analysis.primary_topic ?? video.title,
    tier_score,
  };
}
