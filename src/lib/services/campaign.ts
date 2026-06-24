import { v4 as uuidv4 } from "uuid";
import { analyzeProduct } from "@/lib/services/product";
import { generatePersonas } from "@/lib/services/audience";
import { buildSearchQueries, searchYouTubeVideos } from "@/lib/youtube/search";
import { analyzeTranscript } from "@/lib/services/transcript";
import { matchContext } from "@/lib/services/match";
import {
  buildRecommendations,
  checkBrandSafety,
  classifyIntent,
  predictPerformance,
  type ScoredVideo,
} from "@/lib/services/recommend";
import {
  calculateScore,
  intentToScore,
  purchaseIntentToScore,
} from "@/lib/scoring/engine";
import { saveCampaign, warnIfNoDatabase } from "@/lib/db";
import type { CampaignAnalysisResponse, CampaignInput } from "@/lib/types/campaign";
import { DEFAULT_MODULE_STATUS as moduleStatus } from "@/lib/types/campaign";

function getAnalyzeTopVideos(): number {
  return parseInt(process.env.ANALYZE_TOP_VIDEOS ?? "10", 10);
}

function getMaxSearchResults(): number {
  return parseInt(process.env.YOUTUBE_SEARCH_MAX_RESULTS ?? "50", 10);
}

export async function runCampaignAnalysis(
  input: CampaignInput,
  campaignId?: string
): Promise<CampaignAnalysisResponse> {
  warnIfNoDatabase();
  const id = campaignId ?? uuidv4();

  const productAnalysis = await analyzeProduct(input.product);
  const personas = await generatePersonas(productAnalysis, input.audience);

  const queries = buildSearchQueries(
    productAnalysis.keywords,
    input.product.product_name
  );
  const { videos } = await searchYouTubeVideos(queries, getMaxSearchResults());

  const productText = [
    input.product.product_name,
    input.product.description,
    productAnalysis.category,
    ...productAnalysis.keywords,
  ].join(" ");

  const topVideos = videos
    .sort((a, b) => (b.view_count ?? 0) - (a.view_count ?? 0))
    .slice(0, getAnalyzeTopVideos());

  const scoredVideos: ScoredVideo[] = [];
  const scoreBreakdowns = [];

  for (const video of topVideos) {
    try {
      const transcriptAnalysis = await analyzeTranscript(video.video_id, {
        title: video.title,
        description: video.description,
      });

      const intentResult = classifyIntent(video.title);
      const safetyResult = await checkBrandSafety(
        `${video.title} ${video.description ?? ""}`
      );

      if (!safetyResult.safe) continue;

      const videoText = [
        video.title,
        video.description ?? "",
        transcriptAnalysis.primary_topic,
        ...transcriptAnalysis.keywords,
      ].join(" ");

      const matchResult = await matchContext(
        productText,
        videoText,
        id,
        video.video_id
      );

      const performance = predictPerformance(matchResult.match_score);

      const audienceMatch = Math.round(
        (purchaseIntentToScore(transcriptAnalysis.purchase_intent) +
          intentToScore(intentResult.intent)) /
          2
      );

      const score = calculateScore({
        contextMatch: matchResult.match_score,
        audienceMatch,
        intentMatch: intentToScore(intentResult.intent),
        brandSafety: safetyResult.safe ? 100 : 0,
        performancePrediction: matchResult.match_score,
      });

      scoreBreakdowns.push(score);

      scoredVideos.push({
        video,
        score,
        match_score: matchResult.match_score,
        estimated_ctr: performance.estimated_ctr,
        estimated_cpa: performance.estimated_cpa,
        intent: intentResult.intent,
      });
    } catch (err) {
      console.warn(
        `[ASHGITA] Skipping video ${video.video_id}:`,
        err instanceof Error ? err.message : err
      );
    }
  }

  const recommendations = buildRecommendations(scoredVideos);

  const response: CampaignAnalysisResponse = {
    campaign_id: id,
    product_analysis: productAnalysis,
    personas,
    recommended_channels: recommendations.recommended_channels,
    recommended_videos: recommendations.recommended_videos,
    best_ad_format: recommendations.best_ad_format,
    estimated_ctr: recommendations.estimated_ctr,
    estimated_cpa: recommendations.estimated_cpa,
    confidence_score: recommendations.confidence_score,
    module_status: moduleStatus,
    score_breakdowns: scoreBreakdowns,
  };

  await saveCampaign(id, input, response);

  return response;
}
