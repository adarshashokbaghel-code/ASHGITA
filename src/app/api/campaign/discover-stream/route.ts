import { NextRequest } from "next/server";
import { z } from "zod";
import { createSSEStream, sseResponse } from "@/lib/sse/encoder";
import { runDiscoveryPipeline } from "@/lib/pipeline/discovery-orchestrator";
import {
  adScheduleRecommendationSchema,
  campaignConfigSchema,
  contextAnalysisSchema,
} from "@/lib/types/context";

export const runtime = "nodejs";
export const maxDuration = 300;

const inputSchema = z.object({
  contextAnalysis: contextAnalysisSchema,
  campaignConfig: campaignConfigSchema,
  queries: z.array(z.string()).optional(),
  campaignId: z.string().uuid().optional(),
  campaignName: z.string().min(1).optional(),
  adSchedule: adScheduleRecommendationSchema.optional(),
  knowledgeBaseId: z.string().uuid().optional(),
  rawInput: z
    .object({
      raw_text: z.string().optional(),
      website_url: z.string().optional(),
      input_type: z.string().optional(),
    })
    .optional(),
});

export async function POST(request: NextRequest) {
  const body = await request.json();
  const input = inputSchema.parse(body);

  const stream = createSSEStream(async (send, close) => {
    try {
      await runDiscoveryPipeline(input, send);
    } catch (err) {
      send("error", {
        message: err instanceof Error ? err.message : "Discovery pipeline failed",
      });
    } finally {
      close();
    }
  });

  return sseResponse(stream);
}
