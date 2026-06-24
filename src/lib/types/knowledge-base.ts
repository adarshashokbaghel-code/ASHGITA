import { z } from "zod";
import {
  adScheduleRecommendationSchema,
  contextAnalysisSchema,
} from "@/lib/types/context";

export const kbRawInputSchema = z.object({
  raw_text: z.string().optional(),
  website_url: z.string().optional(),
  input_type: z.enum(["text", "website", "document", "mixed"]).optional(),
});

export const knowledgeBaseEntrySchema = z.object({
  kb_id: z.string().uuid(),
  name: z.string().min(1),
  description: z.string().optional(),
  entity_name: z.string(),
  context: contextAnalysisSchema,
  ad_schedule: adScheduleRecommendationSchema.optional(),
  raw_input: kbRawInputSchema.optional(),
  youtube_search_queries: z.array(z.string()).default([]),
  created_at: z.string(),
  updated_at: z.string(),
});

export const createKnowledgeBaseSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  context: contextAnalysisSchema,
  ad_schedule: adScheduleRecommendationSchema.optional(),
  raw_input: kbRawInputSchema.optional(),
  youtube_search_queries: z.array(z.string()).optional(),
});

export type KnowledgeBaseEntry = z.infer<typeof knowledgeBaseEntrySchema>;
export type CreateKnowledgeBaseInput = z.infer<typeof createKnowledgeBaseSchema>;
