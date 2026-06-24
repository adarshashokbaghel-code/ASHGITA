import { NextRequest } from "next/server";
import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { checkBrandSafety } from "@/lib/services/recommend";

const inputSchema = z.object({
  text: z.string().min(1),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { text } = inputSchema.parse(body);
    const result = await checkBrandSafety(text);
    return apiSuccess(result);
  } catch (err) {
    return handleApiError(err);
  }
}
