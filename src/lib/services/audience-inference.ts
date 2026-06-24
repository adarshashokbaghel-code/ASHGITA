import type { CampaignConfig } from "@/lib/types/context";
import type {
  CommentAnalysis,
  TranscriptResult,
  YouTubeVideo,
} from "@/lib/types/campaign";
import type { FrameAnalysis } from "@/lib/types/campaign";

export interface AudienceProfile {
  inferred_age_cohorts: string[];
  inferred_interests: string[];
  language_signals: string[];
  audience_match_score: number;
  alignment_summary: string;
}

function parseAgeRange(range: string): { min: number; max: number } {
  const match = range.match(/(\d+)\s*[-–]\s*(\d+)/);
  if (match) return { min: parseInt(match[1], 10), max: parseInt(match[2], 10) };
  if (range.includes("18")) return { min: 18, max: 34 };
  return { min: 18, max: 65 };
}

function cohortOverlapsTarget(cohort: string, targetMin: number, targetMax: number): boolean {
  const nums = cohort.match(/\d+/g)?.map(Number) ?? [];
  if (nums.length >= 2) {
    return nums[0] <= targetMax && nums[1] >= targetMin;
  }
  const lower = cohort.toLowerCase();
  if (lower.includes("student") || lower.includes("teen")) return targetMin <= 24;
  if (lower.includes("professional") || lower.includes("working")) return targetMax >= 25;
  return true;
}

export function inferAudienceProfile(
  config: CampaignConfig,
  transcript: TranscriptResult,
  comments: CommentAnalysis,
  frames: FrameAnalysis,
  video: YouTubeVideo
): AudienceProfile {
  const target = parseAgeRange(config.age_range);
  const cohorts = [
    ...comments.audience_age_signals,
    transcript.audience_type,
    ...frames.visual_topics.filter((t) =>
      /student|teen|professional|parent|adult|youth/i.test(t)
    ),
  ].filter(Boolean);

  const uniqueCohorts = [...new Set(cohorts)].slice(0, 6);
  const overlapCount = uniqueCohorts.filter((c) =>
    cohortOverlapsTarget(c, target.min, target.max)
  ).length;

  const interestSignals = [
    ...config.interests,
    ...transcript.secondary_topics.slice(0, 4),
    ...comments.top_themes.slice(0, 4),
  ];
  const uniqueInterests = [...new Set(interestSignals)].slice(0, 8);

  const languageSignals = [
    video.language,
    ...(video.tags ?? []).slice(0, 3),
  ].filter(Boolean) as string[];

  let audience_match_score = 55;
  if (uniqueCohorts.length > 0) {
    audience_match_score = Math.round(40 + (overlapCount / uniqueCohorts.length) * 50);
  }

  const interestOverlap = config.interests.filter((i) =>
    uniqueInterests.some((s) => s.toLowerCase().includes(i.toLowerCase()))
  ).length;
  if (config.interests.length > 0) {
    audience_match_score = Math.round(
      audience_match_score * 0.6 + (interestOverlap / config.interests.length) * 100 * 0.4
    );
  }

  audience_match_score = Math.min(100, Math.max(0, audience_match_score));

  return {
    inferred_age_cohorts: uniqueCohorts,
    inferred_interests: uniqueInterests,
    language_signals: languageSignals,
    audience_match_score,
    alignment_summary: `Audience signals suggest ${uniqueCohorts.join(", ") || "general viewers"} with ${transcript.purchase_intent.toLowerCase()} purchase intent.`,
  };
}
