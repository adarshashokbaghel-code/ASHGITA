import { NextRequest } from "next/server";
import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { classifyIntent } from "@/lib/services/recommend";

const inputSchema = z.object({
  title: z.string().min(1),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { title } = inputSchema.parse(body);
    const result = classifyIntent(title);
    return apiSuccess(result);
  } catch (err) {
    return handleApiError(err);
  }
}
