import { NextRequest } from "next/server";
import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { predictPerformance } from "@/lib/services/recommend";

const inputSchema = z.object({
  match_score: z.number().min(0).max(100),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { match_score } = inputSchema.parse(body);
    const result = predictPerformance(match_score);
    return apiSuccess(result);
  } catch (err) {
    return handleApiError(err);
  }
}
