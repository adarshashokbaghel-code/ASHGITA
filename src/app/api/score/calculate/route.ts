import { NextRequest } from "next/server";
import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { calculateScore } from "@/lib/scoring/engine";

const inputSchema = z.object({
  context_match: z.number().min(0).max(100),
  audience_match: z.number().min(0).max(100),
  intent_match: z.number().min(0).max(100),
  brand_safety: z.number().min(0).max(100),
  performance_prediction: z.number().min(0).max(100),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const input = inputSchema.parse(body);
    const score = calculateScore({
      contextMatch: input.context_match,
      audienceMatch: input.audience_match,
      intentMatch: input.intent_match,
      brandSafety: input.brand_safety,
      performancePrediction: input.performance_prediction,
    });
    return apiSuccess(score);
  } catch (err) {
    return handleApiError(err);
  }
}
