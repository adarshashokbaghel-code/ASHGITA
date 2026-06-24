import type { AdScheduleRecommendation, ContextAnalysis } from "@/lib/types/context";
import type { KnowledgeBaseEntry } from "@/lib/types/knowledge-base";

function mapInputType(
  inputType?: string
): "text" | "website" | "document" | "mixed" | undefined {
  if (!inputType) return undefined;
  if (inputType === "description") return "text";
  if (["text", "website", "document", "mixed"].includes(inputType)) {
    return inputType as "text" | "website" | "document" | "mixed";
  }
  return "mixed";
}

/** Build API payload from a completed context-agent analysis (same shape as live campaign run). */
export function buildKbPayloadFromAnalysis(input: {
  name: string;
  description?: string;
  context: ContextAnalysis;
  ad_schedule?: AdScheduleRecommendation | null;
  raw_text?: string;
  website_url?: string;
  input_type?: string;
  youtube_search_queries: string[];
}) {
  return {
    name: input.name.trim() || input.context.entity_name,
    description: input.description?.trim() || input.context.summary.slice(0, 200),
    context: input.context,
    ad_schedule: input.ad_schedule ?? undefined,
    raw_input: {
      raw_text: input.raw_text?.trim() || undefined,
      website_url: input.website_url?.trim() || undefined,
      input_type: mapInputType(input.input_type),
    },
    youtube_search_queries: input.youtube_search_queries.filter(Boolean),
  };
}

export function entryToFormValues(entry: KnowledgeBaseEntry) {
  const queries = Array.isArray(entry.context.youtube_search_queries)
    ? entry.context.youtube_search_queries
    : Object.values(entry.context.youtube_search_queries ?? {}).flat();

  return {
    name: entry.name,
    raw_text: entry.raw_input?.raw_text ?? "",
    website_url: entry.raw_input?.website_url ?? "",
    input_type: (entry.raw_input?.input_type === "text"
      ? "description"
      : entry.raw_input?.input_type ?? "mixed") as "description" | "website" | "document" | "mixed",
    youtube_search_queries:
      entry.youtube_search_queries.length > 0 ? entry.youtube_search_queries : queries,
  };
}
