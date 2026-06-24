import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { analyzeContext } from "@/lib/services/context";
import { rawContextInputSchema } from "@/lib/types/context";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const input = rawContextInputSchema.parse(body);
    const result = await analyzeContext(input);
    return apiSuccess(result);
  } catch (err) {
    return handleApiError(err);
  }
}
