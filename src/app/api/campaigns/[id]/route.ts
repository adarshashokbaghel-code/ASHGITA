import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { getCampaign } from "@/lib/db/campaigns";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const campaign = await getCampaign(id);
    if (!campaign) {
      return handleApiError(new Error("Campaign not found"));
    }
    return apiSuccess({ campaign });
  } catch (err) {
    return handleApiError(err);
  }
}
