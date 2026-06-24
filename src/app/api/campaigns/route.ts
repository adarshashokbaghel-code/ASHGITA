import { NextRequest } from "next/server";
import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { listCampaigns } from "@/lib/db/campaigns";

export async function GET() {
  try {
    const campaigns = await listCampaigns(100);
    return apiSuccess({ campaigns });
  } catch (err) {
    return handleApiError(err);
  }
}

const createSchema = z.object({
  campaign_name: z.string().min(1),
  knowledge_base_id: z.string().uuid().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const input = createSchema.parse(body);
    const { createCampaignDraft } = await import("@/lib/db/campaigns");
    const campaign = await createCampaignDraft(input);
    return apiSuccess({ campaign });
  } catch (err) {
    return handleApiError(err);
  }
}
