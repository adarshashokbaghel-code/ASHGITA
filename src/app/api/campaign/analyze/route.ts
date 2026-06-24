import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { runCampaignAnalysis } from "@/lib/services/campaign";
import { campaignInputSchema } from "@/lib/types/campaign";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const input = campaignInputSchema.parse(body);
    const result = await runCampaignAnalysis(input);
    return apiSuccess(result);
  } catch (err) {
    return handleApiError(err);
  }
}
