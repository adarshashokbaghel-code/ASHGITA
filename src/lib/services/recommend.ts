import type {
  ChannelRecommendation,
  VideoRecommendation,
  ScoreBreakdown,
  YouTubeVideo,
} from "@/lib/types/campaign";

export interface ScoredVideo {
  video: YouTubeVideo;
  score: ScoreBreakdown;
  match_score: number;
  estimated_ctr: string;
  estimated_cpa: string;
  intent: string;
}

export function predictPerformance(matchScore: number): {
  status: "stub";
  estimated_ctr: string;
  estimated_cpa: string;
  estimated_roas: string;
} {
  const ctr = (2 + matchScore * 0.05).toFixed(1);
  const cpa = (15 - matchScore * 0.08).toFixed(1);
  const roas = (1.5 + matchScore * 0.02).toFixed(1);

  return {
    status: "stub",
    estimated_ctr: `${ctr}%`,
    estimated_cpa: `$${cpa}`,
    estimated_roas: `${roas}x`,
  };
}

export function classifyIntent(title: string): {
  status: "stub";
  intent: "Awareness" | "Consideration" | "Purchase";
} {
  const lower = title.toLowerCase();

  if (
    lower.includes("review") ||
    lower.includes("unboxing") ||
    lower.includes("vs") ||
    lower.includes("buy")
  ) {
    return { status: "stub", intent: "Purchase" };
  }

  if (
    lower.includes("best") ||
    lower.includes("top") ||
    lower.includes("compare") ||
    lower.includes("comparison")
  ) {
    return { status: "stub", intent: "Consideration" };
  }

  return { status: "stub", intent: "Awareness" };
}

export async function checkBrandSafety(text: string): Promise<{
  status: "live" | "stub";
  safe: boolean;
  flags?: string[];
}> {
  if (!process.env.OPENAI_API_KEY) {
    return { status: "stub", safe: true };
  }

  try {
    const { getOpenAIClient } = await import("@/lib/openai/client");
    const openai = getOpenAIClient();
    const moderation = await openai.moderations.create({ input: text.slice(0, 5000) });
    const result = moderation.results[0];

    const flags: string[] = [];
    if (result.flagged) {
      const categories = result.categories as unknown as Record<string, boolean>;
      for (const [key, value] of Object.entries(categories)) {
        if (value) flags.push(key);
      }
    }

    return {
      status: "live",
      safe: !result.flagged,
      flags: flags.length > 0 ? flags : undefined,
    };
  } catch {
    return { status: "stub", safe: true };
  }
}

export async function understandVideo(
  video: import("@/lib/types/campaign").YouTubeVideo
): Promise<import("@/lib/types/campaign").FrameAnalysis> {
  const { analyzeVideoFrames } = await import("@/lib/video/frame-analyzer");
  return analyzeVideoFrames(video);
}

export function buildRecommendations(
  scoredVideos: ScoredVideo[]
): {
  recommended_videos: VideoRecommendation[];
  recommended_channels: ChannelRecommendation[];
  best_ad_format: string;
  estimated_ctr: string;
  estimated_cpa: string;
  confidence_score: number;
} {
  const sorted = [...scoredVideos].sort(
    (a, b) => b.score.video_score - a.score.video_score
  );

  const recommended_videos: VideoRecommendation[] = sorted
    .slice(0, 10)
    .map((sv) => ({
      video_id: sv.video.video_id,
      title: sv.video.title,
      channel_title: sv.video.channel_title,
      channel_id: sv.video.channel_id,
      score: sv.score.video_score,
      match_score: sv.match_score,
      estimated_ctr: sv.estimated_ctr,
      estimated_cpa: sv.estimated_cpa,
      intent: sv.intent,
      thumbnail_url: sv.video.thumbnail_url,
    }));

  const channelMap = new Map<string, ChannelRecommendation>();

  for (const sv of sorted) {
    const existing = channelMap.get(sv.video.channel_id);
    if (!existing || sv.score.video_score > existing.score) {
      channelMap.set(sv.video.channel_id, {
        channel_id: sv.video.channel_id,
        channel_title: sv.video.channel_title,
        score: sv.score.video_score,
        video_count: (existing?.video_count ?? 0) + 1,
        estimated_ctr: sv.estimated_ctr,
        estimated_roas: predictPerformance(sv.match_score).estimated_roas ?? "2.0x",
      });
    } else if (existing) {
      existing.video_count += 1;
    }
  }

  const recommended_channels = [...channelMap.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  const topScore = sorted[0]?.score.video_score ?? 0;
  const avgCtr =
    sorted.length > 0
      ? (
          sorted.reduce(
            (sum, v) => sum + parseFloat(v.estimated_ctr.replace("%", "")),
            0
          ) / sorted.length
        ).toFixed(1)
      : "0.0";

  const avgCpa =
    sorted.length > 0
      ? (
          sorted.reduce(
            (sum, v) => sum + parseFloat(v.estimated_cpa.replace("$", "")),
            0
          ) / sorted.length
        ).toFixed(1)
      : "0.0";

  return {
    recommended_videos,
    recommended_channels,
    best_ad_format: topScore > 80 ? "Skippable" : "Non-Skippable",
    estimated_ctr: `${avgCtr}%`,
    estimated_cpa: `$${avgCpa}`,
    confidence_score: Math.min(99, Math.max(50, topScore)),
  };
}
