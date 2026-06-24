import { NextRequest } from "next/server";
import { apiSuccess, apiError, handleApiError } from "@/lib/api/response";
import { getCampaign } from "@/lib/db";
import { getDiscoveryCampaign } from "@/lib/db/discovery";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const discovery = await getDiscoveryCampaign(id);
    if (discovery) {
      return apiSuccess(discovery);
    }

    const campaign = await getCampaign(id);

    if (!campaign) {
      return apiError("Campaign not found", "NOT_FOUND", 404);
    }

    return apiSuccess(campaign);
  } catch (err) {
    return handleApiError(err);
  }
}
