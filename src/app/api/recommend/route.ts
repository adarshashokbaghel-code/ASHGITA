import { NextRequest } from "next/server";
import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { buildRecommendations, type ScoredVideo } from "@/lib/services/recommend";
import { calculateScore } from "@/lib/scoring/engine";
import { youtubeVideoSchema } from "@/lib/types/campaign";

const scoredVideoInputSchema = z.object({
  video: youtubeVideoSchema,
  match_score: z.number(),
  estimated_ctr: z.string(),
  estimated_cpa: z.string(),
  intent: z.string(),
  score: z.object({
    context_match: z.number(),
    audience_match: z.number(),
    intent_match: z.number(),
    brand_safety: z.number(),
    performance_prediction: z.number(),
    video_score: z.number(),
  }).optional(),
});

const inputSchema = z.object({
  scored_videos: z.array(scoredVideoInputSchema),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { scored_videos } = inputSchema.parse(body);

    const scored: ScoredVideo[] = scored_videos.map((sv) => ({
      video: sv.video,
      match_score: sv.match_score,
      estimated_ctr: sv.estimated_ctr,
      estimated_cpa: sv.estimated_cpa,
      intent: sv.intent,
      score: sv.score ?? calculateScore({
        contextMatch: sv.match_score,
        audienceMatch: 70,
        intentMatch: 70,
        brandSafety: 100,
        performancePrediction: sv.match_score,
      }),
    }));

    const recommendations = buildRecommendations(scored);
    return apiSuccess(recommendations);
  } catch (err) {
    return handleApiError(err);
  }
}
