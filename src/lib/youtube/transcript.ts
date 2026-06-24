import { google } from "googleapis";
import type { YouTubeVideo } from "@/lib/types/campaign";

function getYouTubeClient() {
  const key = process.env.YOUTUBE_API_KEY ?? "";
  if (!key) throw new Error("YOUTUBE_API_KEY is not configured");
  return google.youtube({ version: "v3", auth: key });
}

async function downloadCaptionTrack(
  captionId: string
): Promise<string | null> {
  try {
    const key = process.env.YOUTUBE_API_KEY ?? "";
    const url = `https://www.googleapis.com/youtube/v3/captions/${captionId}?tfmt=srt&key=${key}`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const srt = await res.text();
    return srt
      .replace(/\d+\n\d{2}:\d{2}:\d{2},\d{3} --> \d{2}:\d{2}:\d{2},\d{3}\n/g, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  } catch {
    return null;
  }
}

export async function fetchCaptionsViaApi(videoId: string): Promise<string | null> {
  try {
    const youtube = getYouTubeClient();
    const list = await youtube.captions.list({
      part: ["snippet"],
      videoId,
    });

    const tracks = list.data.items ?? [];
    const preferred =
      tracks.find((t) => t.snippet?.language?.startsWith("en")) ??
      tracks.find((t) => t.snippet?.language?.startsWith("hi")) ??
      tracks[0];

    if (!preferred?.id) return null;
    return downloadCaptionTrack(preferred.id);
  } catch {
    return null;
  }
}

export async function fetchTranscriptScraped(videoId: string): Promise<string | null> {
  try {
    const { YoutubeTranscript } = await import("youtube-transcript");
    const segments = await YoutubeTranscript.fetchTranscript(videoId);
    return segments.map((s) => s.text).join(" ");
  } catch {
    return null;
  }
}

export async function fetchTranscriptWithFallback(
  videoId: string,
  video?: Pick<YouTubeVideo, "title" | "description">
): Promise<{
  text: string;
  source: "scraped" | "captions" | "description_fallback";
  confidence: "high" | "medium" | "low";
}> {
  const scraped = await fetchTranscriptScraped(videoId);
  if (scraped && scraped.length > 50) {
    return { text: scraped, source: "scraped", confidence: "high" };
  }

  const captions = await fetchCaptionsViaApi(videoId);
  if (captions && captions.length > 50) {
    return { text: captions, source: "captions", confidence: "high" };
  }

  const fallback = [video?.title ?? "", video?.description ?? ""].filter(Boolean).join("\n\n");
  if (fallback.length < 20) {
    throw new Error(`No transcript or description available for video ${videoId}`);
  }

  return {
    text: fallback,
    source: "description_fallback",
    confidence: "low",
  };
}
