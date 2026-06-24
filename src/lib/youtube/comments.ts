import { google } from "googleapis";
import type { CommentAnalysis } from "@/lib/types/campaign";
import { chatJSON } from "@/lib/openai/client";
import { COMMENT_ANALYSIS_PROMPT } from "@/lib/openai/prompts";

function getYouTubeClient() {
  const key = process.env.YOUTUBE_API_KEY ?? "";
  if (!key) throw new Error("YOUTUBE_API_KEY is not configured");
  return google.youtube({ version: "v3", auth: key });
}

export async function fetchTopComments(
  videoId: string,
  maxComments = 20
): Promise<string[]> {
  try {
    const youtube = getYouTubeClient();
    const response = await youtube.commentThreads.list({
      part: ["snippet"],
      videoId,
      maxResults: Math.min(maxComments, 20),
      order: "relevance",
      textFormat: "plainText",
    });

    return (response.data.items ?? [])
      .map((item) => item.snippet?.topLevelComment?.snippet?.textDisplay ?? "")
      .filter(Boolean);
  } catch {
    return [];
  }
}

export async function analyzeComments(
  videoId: string,
  title?: string
): Promise<CommentAnalysis> {
  const comments = await fetchTopComments(videoId);

  if (comments.length === 0) {
    return {
      sentiment: "Neutral",
      purchase_intent: "Medium",
      audience_age_signals: [],
      competitor_mentions: [],
      ai_slop_likelihood: "low",
      top_themes: [],
      sample_size: 0,
    };
  }

  const result = await chatJSON<CommentAnalysis>(
    COMMENT_ANALYSIS_PROMPT,
    JSON.stringify({
      video_id: videoId,
      title,
      comments: comments.slice(0, 20),
    })
  );

  return {
    sentiment: result.sentiment ?? "Neutral",
    purchase_intent: result.purchase_intent ?? "Medium",
    audience_age_signals: result.audience_age_signals ?? [],
    competitor_mentions: result.competitor_mentions ?? [],
    ai_slop_likelihood: result.ai_slop_likelihood ?? "low",
    top_themes: result.top_themes ?? [],
    sample_size: comments.length,
  };
}
