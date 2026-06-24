import { NextRequest } from "next/server";
import { z } from "zod";
import { createSSEStream, sseResponse } from "@/lib/sse/encoder";
import { planSearchQueries } from "@/lib/search/query-planner";
import { discoverYouTubeVideos } from "@/lib/youtube/search";

export const runtime = "nodejs";
export const maxDuration = 120;

const inputSchema = z.object({
  keywords: z.array(z.string()).min(1),
  product_name: z.string().min(1),
  max_results: z.number().optional(),
  region_code: z.string().optional(),
  market: z.string().optional(),
});

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { keywords, product_name, max_results, region_code, market } =
    inputSchema.parse(body);

  const planned = planSearchQueries(
    {
      entity_name: product_name,
      entity_type: "",
      industry: "",
      category: "",
      summary: "",
      target_audience: "",
      campaign_objectives: [],
      pain_points: [],
      value_propositions: [],
      competitors: [],
      keywords,
      youtube_search_queries: keywords,
      suggested_personas: [],
      intent_level: "Medium",
      product_details: {
        brand_name: product_name,
        full_description: "",
        offerings: [],
        features: [],
        target_customers: [],
        geographies: ["India"],
        differentiators: [],
        ctas: [],
      },
      scraped_sources: [],
      mindset_signals: [],
      brand_safety_themes: [],
    },
    {
      goal: "Lead Generation",
      market: market ?? "India",
      budget: 100000,
      age_range: "18-34",
      gender: "All",
      interests: keywords.slice(0, 3),
      selected_personas: [],
      videos_to_search: max_results ?? 50,
      videos_to_analyze: 10,
      region_code,
    },
    keywords
  );

  const maxResults = max_results ?? 50;

  const stream = createSSEStream(async (send, close) => {
    send("search_start", {
      queries: planned.map((p) => p.query),
      region: region_code ?? "IN",
    });

    for (const p of planned) {
      send("search_query", { query: p.query, bucket: p.bucket, status: "running" });
    }

    const { videos, queries_used } = await discoverYouTubeVideos(planned, {
      maxResults,
      regionCode: region_code,
      campaignContextText: [product_name, ...keywords].join(" "),
    });

    for (const q of queries_used) {
      send("search_query", {
        query: q,
        status: "done",
        found: videos.filter((v) => v.search_query_matched === q).length,
      });
    }

    for (const video of videos) {
      send("search_video", { query: video.search_query_matched, video });
    }

    send("search_complete", { videos, queries: queries_used, total: videos.length });
    close();
  });

  return sseResponse(stream);
}
