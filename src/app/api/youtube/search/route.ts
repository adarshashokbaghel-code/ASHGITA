import { NextRequest } from "next/server";
import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { buildSearchQueries, searchYouTubeVideos } from "@/lib/youtube/search";

const inputSchema = z.object({
  keywords: z.array(z.string()).min(1),
  product_name: z.string().min(1),
  max_results: z.number().optional(),
  region_code: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { keywords, product_name, max_results, region_code } = inputSchema.parse(body);
    const queries = buildSearchQueries(keywords, product_name);
    const maxResults =
      max_results ??
      parseInt(process.env.YOUTUBE_SEARCH_MAX_RESULTS ?? "50", 10);
    const result = await searchYouTubeVideos(queries, maxResults, region_code);
    return apiSuccess({ videos: result.videos, queries: result.queries_used });
  } catch (err) {
    return handleApiError(err);
  }
}
