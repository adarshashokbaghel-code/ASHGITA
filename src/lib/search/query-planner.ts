import type { CampaignConfig, ContextAnalysis } from "@/lib/types/context";

export type QueryBucket =
  | "brand"
  | "category"
  | "competitor"
  | "intent"
  | "persona"
  | "mindset"
  | "reviews"
  | "comparisons"
  | "tutorials";

export interface PlannedQuery {
  query: string;
  bucket: QueryBucket;
  weight: number;
}

const BUCKET_WEIGHTS: Record<QueryBucket, number> = {
  comparisons: 1.0,
  competitor: 0.95,
  reviews: 0.9,
  intent: 0.85,
  persona: 0.8,
  tutorials: 0.75,
  mindset: 0.7,
  brand: 0.65,
  category: 0.6,
};

function dedupeQueries(items: PlannedQuery[]): PlannedQuery[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = item.query.toLowerCase().trim();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function flattenStructuredQueries(
  raw: ContextAnalysis["youtube_search_queries"]
): { query: string; bucket: QueryBucket }[] {
  if (Array.isArray(raw)) {
    return raw.map((q) => ({ query: q, bucket: "category" as QueryBucket }));
  }
  const out: { query: string; bucket: QueryBucket }[] = [];
  const buckets = raw as Record<string, string[]>;
  for (const [key, queries] of Object.entries(buckets)) {
    const bucket = (["reviews", "comparisons", "tutorials", "competitor", "persona"].includes(key)
      ? key
      : "category") as QueryBucket;
    for (const q of queries ?? []) {
      if (q?.trim()) out.push({ query: q.trim(), bucket });
    }
  }
  return out;
}

export interface QueryPlannerOptions {
  maxQueries?: number;
  includeHindi?: boolean;
}

export function planSearchQueries(
  context: ContextAnalysis,
  config: CampaignConfig,
  userQueries?: string[],
  options: QueryPlannerOptions = {}
): PlannedQuery[] {
  const maxQueries = options.maxQueries ?? 25;
  const entity = context.entity_name.trim();
  const category = context.category.trim();
  const industry = context.industry.trim();
  const planned: PlannedQuery[] = [];

  const add = (query: string, bucket: QueryBucket) => {
    if (query.trim()) planned.push({ query: query.trim(), bucket, weight: BUCKET_WEIGHTS[bucket] });
  };

  if (userQueries?.length) {
    for (const q of userQueries) add(q, "category");
  }

  for (const { query, bucket } of flattenStructuredQueries(context.youtube_search_queries)) {
    add(query, bucket);
  }

  add(entity, "brand");
  add(`${entity} review`, "reviews");
  add(`${entity} review India`, "reviews");
  if (options.includeHindi !== false && config.market.toLowerCase().includes("india")) {
    add(`${entity} review hindi`, "reviews");
  }

  for (const kw of context.keywords.slice(0, 8)) {
    add(kw, "category");
    add(`${kw} YouTube`, "category");
  }

  add(`best ${category}`, "comparisons");
  add(`${category} comparison`, "comparisons");
  add(`${category} vs`, "comparisons");
  add(`${industry} ${category} review`, "reviews");

  for (const competitor of context.competitors.slice(0, 5)) {
    add(`${competitor} review`, "competitor");
    add(`${entity} vs ${competitor}`, "competitor");
    add(`${competitor} vs`, "competitor");
  }

  for (const pain of context.pain_points.slice(0, 4)) {
    add(`${pain} solution`, "intent");
    add(`how to ${pain}`, "tutorials");
  }

  for (const signal of context.mindset_signals.slice(0, 5)) {
    add(`${signal} tips`, "mindset");
    add(`${signal} guide`, "tutorials");
  }

  const selectedPersonas = context.suggested_personas.filter((p) =>
    config.selected_personas.length === 0 || config.selected_personas.includes(p.name)
  );

  for (const persona of selectedPersonas.slice(0, 3)) {
    for (const interest of persona.interests.slice(0, 3)) {
      add(interest, "persona");
      add(`${interest} ${category}`, "persona");
    }
  }

  for (const interest of config.interests.slice(0, 5)) {
    add(`${interest} ${category}`, "persona");
  }

  return dedupeQueries(planned).slice(0, maxQueries);
}

export function plannedQueriesToStrings(planned: PlannedQuery[]): string[] {
  return planned.map((p) => p.query);
}

export function normalizeSearchQueriesForUI(
  raw: ContextAnalysis["youtube_search_queries"]
): string[] {
  if (Array.isArray(raw)) return raw;
  return flattenStructuredQueries(raw).map((q) => q.query);
}
