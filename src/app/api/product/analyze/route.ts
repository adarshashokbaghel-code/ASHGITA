import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { analyzeProduct } from "@/lib/services/product";
import { productInputSchema } from "@/lib/types/campaign";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const product = productInputSchema.parse(body);
    const analysis = await analyzeProduct(product);
    return apiSuccess(analysis);
  } catch (err) {
    return handleApiError(err);
  }
}
