import { chatJSON } from "@/lib/openai/client";
import {
  CONTEXT_DEEP_ANALYSIS_PROMPT,
  AD_SCHEDULE_PROMPT,
} from "@/lib/openai/prompts";
import { scrapeWebsite, type ScrapeResult } from "@/lib/scraper/playwright";
import type { SSESend } from "@/lib/sse/encoder";
import type {
  ContextAnalysis,
  RawContextInput,
  AdScheduleRecommendation,
} from "@/lib/types/context";
import { contextAnalysisSchema } from "@/lib/types/context";

export interface FullContextResult {
  analysis: ContextAnalysis;
  scrape?: ScrapeResult;
  ad_schedule: AdScheduleRecommendation;
}

export async function runContextAgent(
  input: RawContextInput,
  onEvent?: SSESend
): Promise<FullContextResult> {
  let scrape: ScrapeResult | undefined;
  let combinedText = input.raw_text?.trim() ?? "";

  if (input.website_url?.trim()) {
    onEvent?.("agent_step", {
      step: "scrape",
      label: "Playwright Browser Agent",
      status: "running",
    });

    scrape = await scrapeWebsite(input.website_url.trim(), onEvent);

    onEvent?.("agent_step", {
      step: "scrape",
      label: "Playwright Browser Agent",
      status: "done",
      detail: `${scrape.pages.length} pages scraped${scrape.urls_discovered ? ` · ${scrape.urls_discovered} URLs in sitemap/crawl` : ""}`,
    });

    combinedText = [combinedText, scrape.combined_text].filter(Boolean).join("\n\n");
  }

  if (!combinedText || combinedText.length < 50) {
    throw new Error(
      "Insufficient content extracted. Provide a longer brief or a valid website URL."
    );
  }

  onEvent?.("agent_step", {
    step: "extract",
    label: "Product Intelligence Extraction",
    status: "running",
  });

  const userPrompt = JSON.stringify({
    input_type: input.input_type,
    website_url: input.website_url,
    scraped_pages: scrape?.pages.map((p) => ({
      url: p.url,
      title: p.title,
      headings: p.headings,
      meta: p.meta_description,
      excerpt: p.text.slice(0, 3000),
    })),
    full_content: combinedText.slice(0, 100000),
  });

  const result = await chatJSON<ContextAnalysis>(
    CONTEXT_DEEP_ANALYSIS_PROMPT,
    userPrompt
  );

  onEvent?.("agent_step", {
    step: "extract",
    label: "Product Intelligence Extraction",
    status: "done",
    detail: result.entity_name,
  });

  onEvent?.("agent_step", {
    step: "schedule",
    label: "Ad Schedule Optimisation (IST)",
    status: "running",
  });

  const adSchedule = await chatJSON<AdScheduleRecommendation>(
    AD_SCHEDULE_PROMPT,
    JSON.stringify({
      entity: result.entity_name,
      industry: result.industry,
      category: result.category,
      target_audience: result.target_audience,
      intent: result.intent_level,
      market: "India",
    })
  );

  onEvent?.("agent_step", {
    step: "schedule",
    label: "Ad Schedule Optimisation (IST)",
    status: "done",
  });

  const analysis = contextAnalysisSchema.parse({
    entity_name: result.entity_name ?? "Unknown",
    entity_type: result.entity_type ?? "Business",
    industry: result.industry ?? "General",
    category: result.category ?? "General",
    summary: result.summary ?? "",
    target_audience: result.target_audience ?? "",
    campaign_objectives: result.campaign_objectives ?? [],
    pain_points: result.pain_points ?? [],
    value_propositions: result.value_propositions ?? [],
    competitors: result.competitors ?? [],
    keywords: result.keywords ?? [],
    youtube_search_queries: result.youtube_search_queries ?? result.keywords ?? [],
    suggested_personas: result.suggested_personas ?? [],
    intent_level: result.intent_level ?? "Medium",
    product_details: result.product_details ?? {
      brand_name: result.entity_name ?? "Unknown",
      full_description: result.summary ?? "",
      offerings: [],
      features: [],
      target_customers: [],
      geographies: ["India"],
      differentiators: [],
      ctas: [],
    },
    scraped_sources: scrape?.pages.map((p) => ({
      url: p.url,
      title: p.title,
      char_count: p.text.length,
    })) ?? result.scraped_sources ?? [],
    mindset_signals: result.mindset_signals ?? [],
    brand_safety_themes: result.brand_safety_themes ?? [],
    placement_strategy: result.placement_strategy ?? {
      conquest_targets: result.competitors ?? [],
      comparison_pairs: (result.competitors ?? []).slice(0, 5).map((c: string) => [
        result.entity_name ?? "Unknown",
        c,
      ] as [string, string]),
      adjacent_topics: result.mindset_signals ?? [],
      intent_moments: result.pain_points ?? [],
      persona_content: (result.suggested_personas ?? []).flatMap(
        (p: { interests?: string[] }) => p.interests ?? []
      ).slice(0, 6),
      negative_signals: ["meme", "roast", "prank"],
    },
  });

  onEvent?.("analysis_complete", { analysis, ad_schedule: adSchedule });

  return { analysis, scrape, ad_schedule: adSchedule };
}
