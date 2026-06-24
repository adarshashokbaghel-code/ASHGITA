import { google, youtube_v3 } from "googleapis";
import type { YouTubeVideo } from "@/lib/types/campaign";
import type { PlannedQuery } from "@/lib/search/query-planner";
import { createEmbedding, cosineSimilarity, embeddingToMatchScore } from "@/lib/embeddings/similarity";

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

export type SearchStrategy = "relevance" | "viewCount" | "date";

export interface DiscoveryProgress {
  onQueryStart?: (query: string, bucket: string) => void;
  onVideoFound?: (video: YouTubeVideo) => void;
  onQueryDone?: (query: string, found: number) => void;
  onSearchError?: (query: string, strategy: SearchStrategy, message: string) => void;
}

export interface DiscoveryFilters {
  minDurationSeconds?: number;
  maxDurationSeconds?: number;
  minViews?: number;
  maxAgeDays?: number;
  minEngagementRate?: number;
  excludeShorts?: boolean;
  relevanceLanguage?: string;
}

export interface DiscoveryOptions {
  maxResults?: number;
  regionCode?: string;
  pagesPerStrategy?: number;
  strategies?: SearchStrategy[];
  filters?: DiscoveryFilters;
  campaignContextText?: string;
}

const DEFAULT_FILTERS: DiscoveryFilters = {
  minDurationSeconds: 180,
  maxDurationSeconds: 2700,
  minViews: 1000,
  maxAgeDays: 365,
  minEngagementRate: 0.001,
  excludeShorts: true,
};

/** @deprecated Use planSearchQueries from query-planner instead */
export function buildSearchQueries(
  queries: string[],
  entityName: string,
  maxQueries = 25
): string[] {
  const base = [...queries, entityName, `${entityName} review`];
  return [...new Set(base.filter(Boolean))].slice(0, maxQueries);
}

export interface SearchResult {
  videos: YouTubeVideo[];
  queries_used: string[];
}

interface RawCandidate extends YouTubeVideo {
  search_query_matched: string;
  search_strategy: SearchStrategy;
  search_bucket: string;
  query_weight: number;
}

async function searchPage(
  youtube: youtube_v3.Youtube,
  query: string,
  strategy: SearchStrategy,
  maxResults: number,
  regionCode?: string,
  relevanceLanguage?: string,
  pageToken?: string,
  publishedAfter?: string
) {
  const params: youtube_v3.Params$Resource$Search$List = {
    part: ["snippet"],
    q: query,
    type: ["video"],
    maxResults: Math.min(maxResults, 50),
  };

  if (regionCode) params.regionCode = regionCode;
  if (relevanceLanguage) params.relevanceLanguage = relevanceLanguage;
  if (pageToken) params.pageToken = pageToken;

  // YouTube API: order + publishedAfter only valid together when order=date
  if (strategy === "date") {
    params.order = "date";
    if (publishedAfter) params.publishedAfter = publishedAfter;
  } else if (strategy === "viewCount") {
    params.order = "viewCount";
  }

  return youtube.search.list(params);
}

async function enrichVideos(
  youtube: youtube_v3.Youtube,
  candidates: RawCandidate[]
): Promise<YouTubeVideo[]> {
  if (candidates.length === 0) return [];

  const ids = candidates.map((v) => v.video_id);
  const detailsResponse = await youtube.videos.list({
    part: ["statistics", "contentDetails", "snippet", "topicDetails"],
    id: ids,
  });

  const channelIds = [
    ...new Set(
      (detailsResponse.data.items ?? [])
        .map((item) => item.snippet?.channelId)
        .filter(Boolean) as string[]
    ),
  ];

  const channelMap = new Map<string, { subscribers: number; videoCount: number }>();
  if (channelIds.length > 0) {
    const channelsResponse = await youtube.channels.list({
      part: ["statistics"],
      id: channelIds,
    });
    for (const ch of channelsResponse.data.items ?? []) {
      if (!ch.id) continue;
      channelMap.set(ch.id, {
        subscribers: parseInt(ch.statistics?.subscriberCount ?? "0", 10),
        videoCount: parseInt(ch.statistics?.videoCount ?? "0", 10),
      });
    }
  }

  const detailsMap = new Map(
    (detailsResponse.data.items ?? []).map((item) => {
      const durationSec = parseDurationSeconds(item.contentDetails?.duration);
      const views = parseInt(item.statistics?.viewCount ?? "0", 10);
      const likes = parseInt(item.statistics?.likeCount ?? "0", 10);
      const comments = parseInt(item.statistics?.commentCount ?? "0", 10);
      const engagement = views > 0 ? (likes + comments) / views : 0;
      const chStats = item.snippet?.channelId
        ? channelMap.get(item.snippet.channelId)
        : undefined;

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
          channel_subscriber_count: chStats?.subscribers,
          channel_video_count: chStats?.videoCount,
        },
      ] as const;
    })
  );

  return candidates.map((v) => {
    const d = detailsMap.get(v.video_id);
    return {
      ...v,
      view_count: d?.view_count ?? 0,
      like_count: d?.like_count,
      comment_count: d?.comment_count,
      engagement_rate: d?.engagement_rate,
      duration_seconds: d?.duration_seconds,
      duration: d?.duration ?? v.duration,
      description: d?.description ?? v.description,
      language: d?.language,
      tags: d?.tags,
      category_id: d?.category_id,
      channel_subscriber_count: d?.channel_subscriber_count,
      channel_video_count: d?.channel_video_count,
    };
  });
}

function passesHardFilters(video: YouTubeVideo, filters: DiscoveryFilters): boolean {
  const views = video.view_count ?? 0;
  const duration = video.duration_seconds ?? 0;
  const engagement = video.engagement_rate ?? 0;

  if (filters.minViews && views < filters.minViews) return false;
  if (filters.minDurationSeconds && duration > 0 && duration < filters.minDurationSeconds) return false;
  if (filters.maxDurationSeconds && duration > filters.maxDurationSeconds) return false;
  if (filters.excludeShorts && duration > 0 && duration < 60) return false;
  if (filters.minEngagementRate && engagement < filters.minEngagementRate) return false;

  if (filters.maxAgeDays && video.published_at) {
    const ageMs = Date.now() - new Date(video.published_at).getTime();
    if (ageMs > filters.maxAgeDays * 86400000) return false;
  }

  return true;
}

function recencyScore(publishedAt?: string): number {
  if (!publishedAt) return 50;
  const ageDays = (Date.now() - new Date(publishedAt).getTime()) / 86400000;
  if (ageDays <= 30) return 100;
  if (ageDays <= 90) return 85;
  if (ageDays <= 180) return 70;
  if (ageDays <= 365) return 55;
  return 35;
}

function engagementScore(rate?: number): number {
  if (rate === undefined) return 40;
  const normalized = Math.min(rate * 500, 1);
  return Math.round(normalized * 100);
}

function channelAuthorityScore(video: YouTubeVideo): number {
  const subs = video.channel_subscriber_count ?? 0;
  const views = video.view_count ?? 0;
  const subScore = Math.min(Math.log10(Math.max(subs, 1)) * 20, 60);
  const viewScore = Math.min(Math.log10(Math.max(views, 1)) * 8, 40);
  return Math.round(subScore + viewScore);
}

export async function computeDiscoveryScores(
  videos: YouTubeVideo[],
  campaignContextText: string,
  queryWeights: Map<string, number>
): Promise<YouTubeVideo[]> {
  let contextEmbedding: number[] | null = null;
  try {
    contextEmbedding = await createEmbedding(campaignContextText);
  } catch {
    // embedding optional for discovery pre-score
  }

  const scored = await Promise.all(
    videos.map(async (video) => {
      let relevanceScore = 50;
      if (contextEmbedding) {
        const videoText = [video.title, video.description ?? ""].join(" ");
        try {
          const videoEmbedding = await createEmbedding(videoText);
          relevanceScore = embeddingToMatchScore(
            cosineSimilarity(contextEmbedding, videoEmbedding)
          );
        } catch {
          relevanceScore = 50;
        }
      }

      const bucketWeight = (queryWeights.get(video.search_query_matched ?? "") ?? 0.6) * 100;
      const discovery_score = Math.round(
        relevanceScore * 0.3 +
          engagementScore(video.engagement_rate) * 0.25 +
          recencyScore(video.published_at) * 0.2 +
          channelAuthorityScore(video) * 0.15 +
          bucketWeight * 0.1
      );

      return { ...video, discovery_score };
    })
  );

  return scored.sort((a, b) => (b.discovery_score ?? 0) - (a.discovery_score ?? 0));
}

const STRATEGIES: SearchStrategy[] = ["relevance", "viewCount", "date"];

function isQuotaExceededError(message: string): boolean {
  return /quota exceeded|quotaExceeded|dailyLimitExceeded/i.test(message);
}

/** Parse YOUTUBE_SEARCH_STRATEGIES env (comma-separated). Default: relevance only (100 units/query). */
export function getSearchStrategies(): SearchStrategy[] {
  const raw = process.env.YOUTUBE_SEARCH_STRATEGIES ?? "relevance";
  const allowed = new Set<SearchStrategy>(STRATEGIES);
  const parsed = raw
    .split(",")
    .map((s) => s.trim() as SearchStrategy)
    .filter((s) => allowed.has(s));
  return parsed.length > 0 ? parsed : ["relevance"];
}

export function getMaxPlannedQueries(): number {
  const n = parseInt(process.env.YOUTUBE_MAX_QUERIES ?? "10", 10);
  return Number.isFinite(n) ? Math.min(Math.max(n, 3), 25) : 10;
}

export async function discoverYouTubeVideos(
  plannedQueries: PlannedQuery[],
  options: DiscoveryOptions = {},
  progress?: DiscoveryProgress
): Promise<SearchResult> {
  const youtube = getYouTubeClient();
  const maxResults = options.maxResults ?? 50;
  const filters = { ...DEFAULT_FILTERS, ...options.filters };
  const pagesPerStrategy = options.pagesPerStrategy ?? 1;
  const strategies = options.strategies ?? getSearchStrategies();
  const regionCode = options.regionCode ?? "IN";
  const publishedAfter = filters.maxAgeDays
    ? new Date(Date.now() - filters.maxAgeDays * 86400000).toISOString()
    : undefined;

  const seen = new Set<string>();
  const rawCandidates: RawCandidate[] = [];
  const queries_used: string[] = [];
  const foundPerQuery = new Map<string, number>();
  let quotaExceeded = false;

  for (const planned of plannedQueries) {
    if (rawCandidates.length >= maxResults * 2 || quotaExceeded) break;
    queries_used.push(planned.query);
    progress?.onQueryStart?.(planned.query, planned.bucket);

    let queryFound = 0;

    for (const strategy of strategies) {
      let pageToken: string | undefined;
      for (let page = 0; page < pagesPerStrategy; page++) {
        if (rawCandidates.length >= maxResults * 2) break;

        const perPage = Math.max(3, Math.ceil(maxResults / plannedQueries.length));

        try {
          const response = await searchPage(
            youtube,
            planned.query,
            strategy,
            perPage,
            regionCode,
            filters.relevanceLanguage,
            pageToken,
            publishedAfter
          );

          for (const item of response.data.items ?? []) {
            const videoId = item.id?.videoId;
            if (!videoId || seen.has(videoId)) continue;
            seen.add(videoId);

            const candidate: RawCandidate = {
              video_id: videoId,
              title: item.snippet?.title ?? "Untitled",
              channel_id: item.snippet?.channelId ?? "",
              channel_title: item.snippet?.channelTitle ?? "Unknown",
              description: item.snippet?.description ?? "",
              published_at: item.snippet?.publishedAt ?? undefined,
              thumbnail_url:
                item.snippet?.thumbnails?.high?.url ??
                item.snippet?.thumbnails?.medium?.url ??
                item.snippet?.thumbnails?.default?.url ??
                undefined,
              search_query_matched: planned.query,
              search_strategy: strategy,
              search_bucket: planned.bucket,
              query_weight: planned.weight,
            };

            rawCandidates.push(candidate);
            queryFound += 1;
            progress?.onVideoFound?.(candidate);
          }

          pageToken = response.data.nextPageToken ?? undefined;
          if (!pageToken) break;
        } catch (err) {
          const message = err instanceof Error ? err.message : "Search failed";
          progress?.onSearchError?.(planned.query, strategy, message);
          if (isQuotaExceededError(message)) {
            quotaExceeded = true;
            break;
          }
          break;
        }
      }
      if (quotaExceeded) break;
    }

    foundPerQuery.set(planned.query, queryFound);
    progress?.onQueryDone?.(planned.query, queryFound);
  }

  const enriched = await enrichVideos(youtube, rawCandidates);
  const filtered = enriched.filter((v) => passesHardFilters(v, filters));

  const queryWeights = new Map(plannedQueries.map((q) => [q.query, q.weight]));
  const contextText =
    options.campaignContextText ??
    plannedQueries.map((q) => q.query).join(" ");

  const ranked = await computeDiscoveryScores(filtered, contextText, queryWeights);
  const videos = ranked.slice(0, maxResults);

  if (videos.length === 0 && rawCandidates.length === 0) {
    const hint = quotaExceeded
      ? "YouTube API daily search quota exceeded (search.list = 100 units; default limit 10,000/day). Wait until midnight Pacific Time, request a quota increase in Google Cloud Console, or lower YOUTUBE_MAX_QUERIES / YOUTUBE_SEARCH_STRATEGIES in .env."
      : "Check YOUTUBE_API_KEY quota and try broader queries.";
    throw new Error(`YouTube search returned no videos. ${hint}`);
  }

  return { videos, queries_used: [...new Set(queries_used)] };
}

/** Legacy batch search — wraps discover for string[] queries */
export async function searchYouTubeVideos(
  queries: string[],
  maxResults = 50,
  regionCode?: string
): Promise<SearchResult> {
  const planned: PlannedQuery[] = queries.map((q) => ({
    query: q,
    bucket: "category",
    weight: 0.6,
  }));
  return discoverYouTubeVideos(planned, { maxResults, regionCode });
}

export function deriveRelevanceLanguage(market: string): string | undefined {
  const m = market.toLowerCase();
  if (m.includes("hindi") || m === "hi") return "hi";
  if (m.includes("english") || m === "en") return "en";
  return undefined;
}
