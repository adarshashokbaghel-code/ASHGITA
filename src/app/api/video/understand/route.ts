import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { analyzeVideoFrames } from "@/lib/video/frame-analyzer";
import type { YouTubeVideo } from "@/lib/types/campaign";
import { z } from "zod";

const inputSchema = z.object({
  video_id: z.string(),
  title: z.string().optional(),
  description: z.string().optional(),
  thumbnail_url: z.string().optional(),
  duration_seconds: z.number().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = inputSchema.parse(await request.json());
    const video: YouTubeVideo = {
      video_id: body.video_id,
      title: body.title ?? "",
      channel_id: "",
      channel_title: "",
      description: body.description,
      thumbnail_url: body.thumbnail_url,
      duration_seconds: body.duration_seconds,
    };
    const result = await analyzeVideoFrames(video);
    return apiSuccess(result);
  } catch (err) {
    return handleApiError(err);
  }
}
