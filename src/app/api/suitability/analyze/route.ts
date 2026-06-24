import { NextRequest } from "next/server";
import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { analyzeSuitability } from "@/lib/services/suitability";
import { contextAnalysisSchema } from "@/lib/types/context";
import { transcriptAnalysisSchema, youtubeVideoSchema } from "@/lib/types/campaign";

const inputSchema = z.object({
  context: contextAnalysisSchema,
  video: youtubeVideoSchema,
  transcript: transcriptAnalysisSchema,
  match_score: z.number(),
  campaign_goal: z.string(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { context, video, transcript, match_score, campaign_goal } =
      inputSchema.parse(body);
    const suitability = await analyzeSuitability(
      context,
      video,
      transcript,
      match_score,
      campaign_goal
    );
    return apiSuccess(suitability);
  } catch (err) {
    return handleApiError(err);
  }
}
