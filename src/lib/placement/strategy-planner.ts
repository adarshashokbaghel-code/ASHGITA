import type {
  CampaignConfig,
  ContextAnalysis,
  PlacementArchetype,
  PlacementStrategy,
} from "@/lib/types/context";
import { planSearchQueries, type PlannedQuery } from "@/lib/search/query-planner";

export interface PlacementLane {
  archetype: PlacementArchetype;
  priority: number;
  queries: string[];
  channel_targets: string[];
  negative_signals: string[];
  budget_share: number;
}

const DEFAULT_NEGATIVE = ["meme", "roast", "prank", "funny compilation"];

const GOAL_LANE_PRIORITY: Record<
  CampaignConfig["goal"],
  Record<PlacementArchetype, number>
> = {
  Enrollment: {
    intent: 1.0,
    comparison: 0.95,
    conquest: 0.9,
    persona: 0.75,
    adjacent: 0.7,
    brand: 0.65,
  },
  Sales: {
    intent: 1.0,
    conquest: 0.95,
    comparison: 0.9,
    brand: 0.75,
    persona: 0.65,
    adjacent: 0.6,
  },
  "Lead Generation": {
    intent: 1.0,
    comparison: 0.9,
    conquest: 0.85,
    persona: 0.75,
    adjacent: 0.7,
    brand: 0.65,
  },
  Consideration: {
    comparison: 1.0,
    intent: 0.95,
    conquest: 0.85,
    brand: 0.8,
    persona: 0.7,
    adjacent: 0.65,
  },
  Awareness: {
    persona: 1.0,
    adjacent: 0.95,
    brand: 0.8,
    intent: 0.65,
    comparison: 0.6,
    conquest: 0.55,
  },
};

function getLaneBudgetShares(): Record<PlacementArchetype, number> {
  const conquest = parseFloat(process.env.PLACEMENT_LANE_BUDGET_CONQUEST ?? "0.35");
  const intent = parseFloat(process.env.PLACEMENT_LANE_BUDGET_INTENT ?? "0.25");
  const comparison = parseFloat(process.env.PLACEMENT_LANE_BUDGET_COMPARISON ?? "0.20");
  const brand = parseFloat(process.env.PLACEMENT_LANE_BUDGET_BRAND ?? "0.10");
  const persona = parseFloat(process.env.PLACEMENT_LANE_BUDGET_PERSONA ?? "0.05");
  const adjacent = parseFloat(process.env.PLACEMENT_LANE_BUDGET_ADJACENT ?? "0.05");

  const raw = { conquest, intent, comparison, brand, persona, adjacent };
  const total = Object.values(raw).reduce((s, v) => s + v, 0) || 1;
  return {
    conquest: raw.conquest / total,
    intent: raw.intent / total,
    comparison: raw.comparison / total,
    brand: raw.brand / total,
    persona: raw.persona / total,
    adjacent: raw.adjacent / total,
  };
}

function buildStrategy(context: ContextAnalysis): PlacementStrategy {
  if (context.placement_strategy) return context.placement_strategy;

  const entity = context.entity_name;
  return {
    conquest_targets: context.competitors.slice(0, 8),
    comparison_pairs: context.competitors.slice(0, 5).map((c) => [entity, c] as [string, string]),
    adjacent_topics: context.mindset_signals.slice(0, 8),
    intent_moments: context.pain_points.slice(0, 6),
    persona_content: context.suggested_personas
      .flatMap((p) => p.interests)
      .slice(0, 6),
    negative_signals: DEFAULT_NEGATIVE,
  };
}

function dedupeStrings(items: string[]): string[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = item.toLowerCase().trim();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function planPlacementLanes(
  context: ContextAnalysis,
  config: CampaignConfig,
  userQueries?: string[]
): PlacementLane[] {
  const strategy = buildStrategy(context);
  const entity = context.entity_name.trim();
  const category = context.category.trim();
  const industry = context.industry.trim();
  const negatives = dedupeStrings([
    ...DEFAULT_NEGATIVE,
    ...(strategy.negative_signals ?? []),
  ]);
  const priorities = GOAL_LANE_PRIORITY[config.goal];
  const budgetShares = getLaneBudgetShares();
  const includeHindi = config.market.toLowerCase().includes("india");

  const lanes: PlacementLane[] = [];

  const conquestQueries = dedupeStrings([
    ...strategy.conquest_targets.map((t) => `${t} review`),
    ...strategy.conquest_targets.map((t) => `${t} honest review`),
    ...strategy.conquest_targets.map((t) => `${t} campus tour`),
    ...strategy.conquest_targets.map((t) => `${t} experience`),
    ...(includeHindi
      ? strategy.conquest_targets.map((t) => `${t} review hindi`)
      : []),
  ]);

  lanes.push({
    archetype: "conquest",
    priority: priorities.conquest,
    queries: conquestQueries,
    channel_targets: strategy.conquest_targets,
    negative_signals: negatives,
    budget_share: budgetShares.conquest,
  });

  const comparisonQueries = dedupeStrings([
    ...strategy.comparison_pairs.map(([a, b]) => `${a} vs ${b}`),
    ...strategy.comparison_pairs.map(([a, b]) => `${b} vs ${a}`),
    ...strategy.comparison_pairs.map(([a, b]) => `${a} or ${b} which is better`),
    `best ${category} comparison`,
    `${category} vs`,
    `${entity} vs`,
  ]);

  lanes.push({
    archetype: "comparison",
    priority: priorities.comparison,
    queries: comparisonQueries,
    channel_targets: [],
    negative_signals: negatives,
    budget_share: budgetShares.comparison,
  });

  const intentQueries = dedupeStrings([
    ...strategy.intent_moments.map((m) => `how to ${m}`),
    ...strategy.intent_moments.map((m) => `${m} guide`),
    ...context.pain_points.slice(0, 4).map((p) => `${p} solution`),
    ...context.pain_points.slice(0, 4).map((p) => `how to ${p}`),
    `${category} worth it`,
    `should I buy ${category}`,
  ]);

  lanes.push({
    archetype: "intent",
    priority: priorities.intent,
    queries: intentQueries,
    channel_targets: [],
    negative_signals: negatives,
    budget_share: budgetShares.intent,
  });

  const adjacentQueries = dedupeStrings([
    ...strategy.adjacent_topics,
    ...strategy.adjacent_topics.map((t) => `${t} tips`),
    ...strategy.adjacent_topics.map((t) => `${t} guide`),
    ...context.mindset_signals.map((s) => `${s} youtube`),
    `${industry} tips`,
  ]);

  lanes.push({
    archetype: "adjacent",
    priority: priorities.adjacent,
    queries: adjacentQueries,
    channel_targets: [],
    negative_signals: negatives,
    budget_share: budgetShares.adjacent,
  });

  const selectedPersonas = context.suggested_personas.filter(
    (p) =>
      config.selected_personas.length === 0 ||
      config.selected_personas.includes(p.name)
  );

  const personaQueries = dedupeStrings([
    ...strategy.persona_content,
    ...strategy.persona_content.map((p) => `${p} ${category}`),
    ...selectedPersonas.flatMap((p) =>
      p.interests.slice(0, 3).map((i) => `${i} vlog`)
    ),
    ...config.interests.map((i) => `${i} ${category}`),
  ]);

  lanes.push({
    archetype: "persona",
    priority: priorities.persona,
    queries: personaQueries,
    channel_targets: [],
    negative_signals: negatives,
    budget_share: budgetShares.persona,
  });

  const brandQueries = dedupeStrings([
    entity,
    `${entity} review`,
    `${entity} review India`,
    ...(includeHindi ? [`${entity} review hindi`] : []),
    `${entity} experience`,
    `${entity} ${category}`,
    ...(userQueries ?? []),
  ]);

  lanes.push({
    archetype: "brand",
    priority: priorities.brand,
    queries: brandQueries,
    channel_targets: [],
    negative_signals: negatives,
    budget_share: budgetShares.brand,
  });

  return lanes
    .map((lane) => ({
      ...lane,
      queries: lane.queries.filter(
        (q) => !negatives.some((n) => q.toLowerCase().includes(n.toLowerCase()))
      ),
    }))
    .filter((lane) => lane.queries.length > 0 || lane.channel_targets.length > 0)
    .sort((a, b) => b.priority - a.priority);
}

export function lanesToPlannedQueries(lanes: PlacementLane[]): PlannedQuery[] {
  const bucketMap: Record<PlacementArchetype, PlannedQuery["bucket"]> = {
    conquest: "competitor",
    comparison: "comparisons",
    intent: "intent",
    adjacent: "mindset",
    persona: "persona",
    brand: "brand",
  };

  const weightMap: Record<PlacementArchetype, number> = {
    conquest: 0.95,
    comparison: 1.0,
    intent: 0.85,
    adjacent: 0.7,
    persona: 0.8,
    brand: 0.65,
  };

  const planned: PlannedQuery[] = [];
  for (const lane of lanes) {
    for (const query of lane.queries) {
      planned.push({
        query,
        bucket: bucketMap[lane.archetype],
        weight: weightMap[lane.archetype] * lane.priority,
      });
    }
  }

  const seen = new Set<string>();
  return planned.filter((p) => {
    const key = p.query.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function allocateQueriesPerLane(
  lanes: PlacementLane[],
  maxQueries: number
): PlannedQuery[] {
  const sorted = [...lanes].sort((a, b) => b.priority - a.priority);
  const allocated: PlannedQuery[] = [];
  let remaining = maxQueries;

  for (const lane of sorted) {
    if (remaining <= 0) break;
    const share = Math.max(1, Math.round(maxQueries * lane.budget_share));
    const take = Math.min(share, lane.queries.length, remaining);

    const bucketMap: Record<PlacementArchetype, PlannedQuery["bucket"]> = {
      conquest: "competitor",
      comparison: "comparisons",
      intent: "intent",
      adjacent: "mindset",
      persona: "persona",
      brand: "brand",
    };

    for (const query of lane.queries.slice(0, take)) {
      allocated.push({
        query,
        bucket: bucketMap[lane.archetype],
        weight: lane.priority,
      });
    }
    remaining -= take;
  }

  const seen = new Set<string>();
  return allocated.filter((p) => {
    const key = p.query.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** Legacy bridge: merge lane queries with query-planner output for backward compatibility */
export function planFullDiscoveryQueries(
  context: ContextAnalysis,
  config: CampaignConfig,
  userQueries?: string[],
  maxQueries?: number
): { lanes: PlacementLane[]; planned: PlannedQuery[] } {
  const lanes = planPlacementLanes(context, config, userQueries);
  const cap = maxQueries ?? 25;
  const laneQueries = allocateQueriesPerLane(lanes, Math.ceil(cap * 0.7));
  const legacy = planSearchQueries(context, config, userQueries, {
    maxQueries: Math.ceil(cap * 0.3),
  });

  const merged = [...laneQueries, ...legacy];
  const seen = new Set<string>();
  const planned = merged.filter((p) => {
    const key = p.query.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, cap);

  return { lanes, planned };
}

export function getTierLimits() {
  return {
    tier1: parseInt(process.env.PLACEMENT_TIER1_LIMIT ?? "80", 10),
    tier2: parseInt(process.env.PLACEMENT_TIER2_LIMIT ?? "30", 10),
  };
}
