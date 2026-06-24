import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { predictAudience } from "@/lib/services/audience";

export async function POST(_request: NextRequest) {
  try {
    const result = await predictAudience();
    return apiSuccess(result);
  } catch (err) {
    return handleApiError(err);
  }
}
