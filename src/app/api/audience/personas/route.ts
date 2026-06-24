import { NextRequest } from "next/server";
import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { generatePersonas } from "@/lib/services/audience";
import { productAnalysisSchema, targetAudienceSchema } from "@/lib/types/campaign";

const inputSchema = z.object({
  product_analysis: productAnalysisSchema,
  audience: targetAudienceSchema,
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { product_analysis, audience } = inputSchema.parse(body);
    const personas = await generatePersonas(product_analysis, audience);
    return apiSuccess({ personas });
  } catch (err) {
    return handleApiError(err);
  }
}
