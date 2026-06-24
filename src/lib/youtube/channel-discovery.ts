import { google, youtube_v3 } from "googleapis";
import type { YouTubeVideo } from "@/lib/types/campaign";
import type { PlacementLane } from "@/lib/placement/strategy-planner";

function getYouTubeApiKey(): string {
  const key = process.env.YOUTUBE_API_KEY ?? "";
  if (!key) {
    throw new Error("YOUTUBE_API_KEY is not configured. Add YOUTUBE_API_KEY to .env");
  }
  return key;
}

function getYouTubeClient() {
  return google.youtube({
    version: "v3",
    auth: getYouTubeApiKey(),
  });
}

function parseDurationSeconds(iso?: string | null): number | undefined {
  if (!iso) return undefined;
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return undefined;
  const h = parseInt(match[1] ?? "0", 10);
  const m = parseInt(match[2] ?? "0", 10);
  const s = parseInt(match[3] ?? "0", 10);
  return h * 3600 + m * 60 + s;
}

function formatDuration(seconds?: number): string | undefined {
  if (seconds === undefined) return undefined;
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export interface ChannelDiscoveryProgress {
  onChannelStart?: (target: string) => void;
  onChannelResolved?: (target: string, channelTitle: string, channelId: string) => void;
  onVideoFound?: (video: YouTubeVideo, target: string) => void;
  onChannelError?: (target: string, message: string) => void;
}

export interface ChannelDiscoveryOptions {
  maxVideosPerChannel?: number;
  maxChannels?: number;
  regionCode?: string;
}

async function resolveChannel(
  youtube: youtube_v3.Youtube,
  target: string,
  regionCode?: string
): Promise<{ channelId: string; channelTitle: string; uploadsPlaylistId: string } | null> {
  const response = await youtube.search.list({
    part: ["snippet"],
    q: target,
    type: ["channel"],
    maxResults: 3,
    ...(regionCode ? { regionCode } : {}),
  });

  const item = response.data.items?.[0];
  const channelId = item?.snippet?.channelId ?? item?.id?.channelId;
  if (!channelId) return null;

  const channelResponse = await youtube.channels.list({
    part: ["contentDetails", "snippet"],
    id: [channelId],
  });

  const channel = channelResponse.data.items?.[0];
  const uploadsPlaylistId = channel?.contentDetails?.relatedPlaylists?.uploads;
  if (!uploadsPlaylistId) return null;

  return {
    channelId,
    channelTitle: channel?.snippet?.title ?? item?.snippet?.channelTitle ?? target,
    uploadsPlaylistId,
  };
}

async function enrichChannelVideos(
  youtube: youtube_v3.Youtube,
  candidates: YouTubeVideo[]
): Promise<YouTubeVideo[]> {
  if (candidates.length === 0) return [];

  const ids = candidates.map((v) => v.video_id);
  const detailsResponse = await youtube.videos.list({
    part: ["statistics", "contentDetails", "snippet"],
    id: ids,
  });

  const detailsMap = new Map(
    (detailsResponse.data.items ?? []).map((item) => {
      const durationSec = parseDurationSeconds(item.contentDetails?.duration);
      const views = parseInt(item.statistics?.viewCount ?? "0", 10);
      const likes = parseInt(item.statistics?.likeCount ?? "0", 10);
      const comments = parseInt(item.statistics?.commentCount ?? "0", 10);
      const engagement = views > 0 ? (likes + comments) / views : 0;

      return [
        item.id,
        {
          view_count: views,
          like_count: likes,
          comment_count: comments,
          engagement_rate: engagement,
          duration_seconds: durationSec,
          duration: formatDuration(durationSec),
          description: item.snippet?.description,
          language: item.snippet?.defaultLanguage ?? item.snippet?.defaultAudioLanguage ?? undefined,
          tags: item.snippet?.tags ?? [],
          category_id: item.snippet?.categoryId ?? undefined,
        },
      ] as const;
    })
  );

  return candidates.map((v) => {
    const d = detailsMap.get(v.video_id);
    return {
      ...v,
      view_count: d?.view_count ?? v.view_count ?? 0,
      like_count: d?.like_count,
      comment_count: d?.comment_count,
      engagement_rate: d?.engagement_rate,
      duration_seconds: d?.duration_seconds,
      duration: d?.duration ?? v.duration,
      description: d?.description ?? v.description,
      language: d?.language,
      tags: d?.tags,
      category_id: d?.category_id,
    };
  });
}

export async function discoverConquestChannelVideos(
  conquestLane: PlacementLane,
  options: ChannelDiscoveryOptions = {},
  progress?: ChannelDiscoveryProgress
): Promise<YouTubeVideo[]> {
  if (conquestLane.channel_targets.length === 0) return [];

  const youtube = getYouTubeClient();
  const maxPerChannel = options.maxVideosPerChannel ?? 20;
  const maxChannels = options.maxChannels ?? conquestLane.channel_targets.length;
  const targets = conquestLane.channel_targets.slice(0, maxChannels);
  const seen = new Set<string>();
  const candidates: YouTubeVideo[] = [];

  for (const target of targets) {
    progress?.onChannelStart?.(target);

    try {
      const resolved = await resolveChannel(youtube, target, options.regionCode);
      if (!resolved) {
        progress?.onChannelError?.(target, "Channel not found");
        continue;
      }

      progress?.onChannelResolved?.(
        target,
        resolved.channelTitle,
        resolved.channelId
      );

      const playlistResponse = await youtube.playlistItems.list({
        part: ["snippet", "contentDetails"],
        playlistId: resolved.uploadsPlaylistId,
        maxResults: maxPerChannel,
      });

      for (const item of playlistResponse.data.items ?? []) {
        const videoId = item.contentDetails?.videoId;
        if (!videoId || seen.has(videoId)) continue;
        seen.add(videoId);

        const video: YouTubeVideo = {
          video_id: videoId,
          title: item.snippet?.title ?? "Untitled",
          channel_id: resolved.channelId,
          channel_title: resolved.channelTitle,
          description: item.snippet?.description ?? "",
          published_at: item.snippet?.publishedAt ?? undefined,
          thumbnail_url:
            item.snippet?.thumbnails?.high?.url ??
            item.snippet?.thumbnails?.medium?.url ??
            item.snippet?.thumbnails?.default?.url ??
            undefined,
          search_query_matched: `channel:${target}`,
          search_strategy: "channel_uploads",
          search_bucket: "competitor",
          placement_archetype: "conquest",
          conquest_target: target,
          discovery_lane: "conquest",
          placement_rationale: `Competitor channel upload from ${target} — viewers researching alternatives`,
          why_not_keyword_match:
            "Discovered via competitor channel uploads, not brand keyword search",
        };

        candidates.push(video);
        progress?.onVideoFound?.(video, target);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Channel discovery failed";
      progress?.onChannelError?.(target, message);
    }
  }

  return enrichChannelVideos(youtube, candidates);
}

export function getConquestChannelBudget(maxVideos: number): number {
  const share = parseFloat(process.env.PLACEMENT_LANE_BUDGET_CONQUEST ?? "0.35");
  return Math.max(5, Math.round(maxVideos * share));
}
