import { NextRequest } from "next/server";
import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { matchContext } from "@/lib/services/match";

const inputSchema = z.object({
  product_text: z.string().min(1),
  video_text: z.string().min(1),
  product_id: z.string().min(1),
  video_id: z.string().min(1),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { product_text, video_text, product_id, video_id } =
      inputSchema.parse(body);
    const match = await matchContext(product_text, video_text, product_id, video_id);
    return apiSuccess(match);
  } catch (err) {
    return handleApiError(err);
  }
}
