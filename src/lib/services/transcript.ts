import { chatJSON } from "@/lib/openai/client";
import {
  DESCRIPTION_FALLBACK_PROMPT,
  TRANSCRIPT_ANALYSIS_PROMPT,
} from "@/lib/openai/prompts";
import { fetchTranscriptWithFallback } from "@/lib/youtube/transcript";
import type { TranscriptResult, YouTubeVideo } from "@/lib/types/campaign";

export async function analyzeTranscript(
  videoId: string,
  video?: Pick<YouTubeVideo, "title" | "description">
): Promise<TranscriptResult> {
  const { text, source, confidence } = await fetchTranscriptWithFallback(
    videoId,
    video
  );
  const truncated = text.slice(0, 12000);
  const prompt =
    source === "description_fallback"
      ? DESCRIPTION_FALLBACK_PROMPT
      : TRANSCRIPT_ANALYSIS_PROMPT;

  const result = await chatJSON<TranscriptResult>(
    prompt,
    JSON.stringify({
      video_id: videoId,
      title: video?.title,
      transcript: truncated,
      source,
    })
  );

  return {
    primary_topic: result.primary_topic ?? "Unknown",
    secondary_topics: result.secondary_topics ?? [],
    sentiment: result.sentiment ?? "Neutral",
    purchase_intent: result.purchase_intent ?? "Medium",
    audience_type: result.audience_type ?? "General",
    brands_mentioned: result.brands_mentioned ?? [],
    keywords: result.keywords ?? [],
    transcript_source: source,
    raw_excerpt: truncated.slice(0, 500),
    confidence: source === "description_fallback" ? "low" : confidence,
  };
}
