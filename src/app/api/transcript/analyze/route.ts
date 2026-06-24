import { NextRequest } from "next/server";
import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { analyzeTranscript } from "@/lib/services/transcript";

const inputSchema = z.object({
  video_id: z.string().min(1),
  title: z.string().optional(),
  description: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { video_id, title, description } = inputSchema.parse(body);
    const analysis = await analyzeTranscript(video_id, {
      title: title ?? "",
      description,
    });
    return apiSuccess(analysis);
  } catch (err) {
    return handleApiError(err);
  }
}
