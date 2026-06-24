import type { PlacementArchetype } from "@/lib/types/context";
import type { YouTubeVideo } from "@/lib/types/campaign";

export interface ArchetypeResult {
  archetype: PlacementArchetype;
  confidence: number;
  conquest_target?: string;
  comparison_entities?: string[];
  rationale: string;
}

export interface ClassifierContext {
  entityName: string;
  competitors: string[];
  category: string;
  discoveryLane?: string;
  negativeSignals?: string[];
}

function normalize(text: string): string {
  return text.toLowerCase().trim();
}

function containsAny(text: string, terms: string[]): string | undefined {
  const lower = normalize(text);
  for (const term of terms) {
    if (term && lower.includes(normalize(term))) return term;
  }
  return undefined;
}

function hasVsPattern(text: string): boolean {
  return /\bvs\.?\b|\bversus\b|\bor\b.*\bwhich\b/i.test(text);
}

function extractComparisonEntities(
  title: string,
  entityName: string,
  competitors: string[]
): string[] {
  const entities = [entityName, ...competitors].filter(Boolean);
  const found = entities.filter((e) => normalize(title).includes(normalize(e)));
  return [...new Set(found)];
}

export function classifyPlacementArchetype(
  video: YouTubeVideo,
  ctx: ClassifierContext
): ArchetypeResult {
  if (video.placement_archetype) {
    return {
      archetype: video.placement_archetype,
      confidence: 0.9,
      conquest_target: video.conquest_target,
      rationale:
        video.placement_rationale ??
        `Pre-tagged as ${video.placement_archetype} from discovery lane`,
    };
  }

  const text = [video.title, video.description ?? "", ...(video.tags ?? [])].join(" ");
  const lane = video.discovery_lane ?? video.search_bucket ?? ctx.discoveryLane;

  if (ctx.negativeSignals?.some((n) => normalize(text).includes(normalize(n)))) {
    return {
      archetype: "adjacent",
      confidence: 0.2,
      rationale: "Negative signal detected — deprioritized",
    };
  }

  const entityHit = containsAny(text, [ctx.entityName]);
  const competitorHit = containsAny(text, ctx.competitors);

  if (lane === "conquest" || video.search_strategy === "channel_uploads") {
    return {
      archetype: "conquest",
      confidence: competitorHit || video.conquest_target ? 0.85 : 0.6,
      conquest_target: competitorHit ?? video.conquest_target,
      rationale: competitorHit
        ? `Conquest placement on content about ${competitorHit}`
        : "Discovered via conquest lane or competitor channel",
    };
  }

  if (hasVsPattern(text) || lane === "comparisons" || lane === "comparison") {
    const entities = extractComparisonEntities(text, ctx.entityName, ctx.competitors);
    return {
      archetype: "comparison",
      confidence: entities.length >= 2 ? 0.9 : 0.7,
      comparison_entities: entities,
      rationale:
        entities.length >= 2
          ? `Comparison content: ${entities.join(" vs ")}`
          : "Comparison-style title or lane",
    };
  }

  if (competitorHit && !entityHit) {
    return {
      archetype: "conquest",
      confidence: 0.8,
      conquest_target: competitorHit,
      rationale: `Competitor ${competitorHit} featured without brand mention — conquest opportunity`,
    };
  }

  if (entityHit) {
    return {
      archetype: "brand",
      confidence: 0.85,
      rationale: `Brand mention: ${entityHit}`,
    };
  }

  const intentPatterns = [
    /how to\b/i,
    /should i\b/i,
    /worth it\b/i,
    /guide\b/i,
    /choose\b/i,
    /best\b/i,
    /review\b/i,
  ];
  if (
    intentPatterns.some((p) => p.test(text)) ||
    lane === "intent" ||
    video.search_bucket === "intent"
  ) {
    return {
      archetype: "intent",
      confidence: 0.75,
      rationale: "Decision-mode or how-to content signals purchase intent",
    };
  }

  if (lane === "persona" || video.search_bucket === "persona") {
    return {
      archetype: "persona",
      confidence: 0.7,
      rationale: "Persona lifestyle or interest content",
    };
  }

  if (lane === "mindset" || lane === "adjacent" || video.search_bucket === "mindset") {
    return {
      archetype: "adjacent",
      confidence: 0.65,
      rationale: "Adjacent audience content — same ICP, different product category",
    };
  }

  return {
    archetype: "adjacent",
    confidence: 0.5,
    rationale: "Default adjacent classification from metadata",
  };
}

export function applyArchetypeToVideo(
  video: YouTubeVideo,
  result: ArchetypeResult
): YouTubeVideo {
  return {
    ...video,
    placement_archetype: result.archetype,
    conquest_target: result.conquest_target ?? video.conquest_target,
    placement_rationale: result.rationale,
    why_not_keyword_match:
      video.why_not_keyword_match ??
      (result.archetype === "conquest" || result.archetype === "adjacent"
        ? "Strategic placement value beyond brand keyword match"
        : undefined),
    tier_reached: video.tier_reached ?? "metadata",
  };
}

export function batchClassifyVideos(
  videos: YouTubeVideo[],
  ctx: ClassifierContext
): YouTubeVideo[] {
  return videos.map((video) => {
    const result = classifyPlacementArchetype(video, ctx);
    return applyArchetypeToVideo(video, result);
  });
}

export function filterMisclassifiedConquest(
  videos: YouTubeVideo[],
  competitors: string[]
): YouTubeVideo[] {
  return videos.filter((video) => {
    if (video.placement_archetype !== "conquest") return true;
    const text = normalize(`${video.title} ${video.description ?? ""}`);
    const hasCompetitor = competitors.some((c) => text.includes(normalize(c)));
    const isChannelUpload = video.search_strategy === "channel_uploads";
    return hasCompetitor || isChannelUpload || Boolean(video.conquest_target);
  });
}
