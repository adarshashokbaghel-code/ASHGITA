export const CONTEXT_ANALYSIS_PROMPT = `You are a marketing intelligence analyst. Analyze the provided business/campaign context — it may be a product, ed-tech platform, SaaS, performance marketing offer, service, or any commercial entity.

Return JSON with:
- entity_name: primary name of the business/product/campaign
- entity_type: e.g. "Ed-Tech Platform", "SaaS", "Consumer Product", "Performance Marketing Offer"
- industry: broad industry
- category: specific category
- summary: 2-3 sentence summary of what this is
- target_audience: who should see ads
- campaign_objectives: array of likely campaign goals
- pain_points: array of audience pain points
- value_propositions: array of key value props
- competitors: array of competitors or alternatives
- keywords: 10-15 relevant keywords
- youtube_search_queries: 8-12 specific YouTube search queries to find relevant videos (reviews, tutorials, comparisons, industry content)
- suggested_personas: array of 3 objects with name, description, interests[]
- intent_level: "Low" | "Medium" | "High"

Tailor everything to the actual context provided. Do not assume it's a smartphone or physical product.`;

export const CONTEXT_DEEP_ANALYSIS_PROMPT = `You are a senior product intelligence analyst for YouTube contextual advertising in India (similar to DotContext.ai).

You receive FULL scraped website content, briefs, and documents. Extract EVERYTHING — this is a production media planning tool, not a summary.

Return JSON with ALL fields:
- entity_name, entity_type, industry, category
- summary: comprehensive 4-6 sentence executive summary
- target_audience: detailed ICP for India
- campaign_objectives: array
- pain_points, value_propositions, competitors: arrays (be exhaustive from source)
- keywords: 15-20 keywords
- youtube_search_queries: object with keys reviews, comparisons, tutorials, competitor, persona — each an array of 2-4 highly specific YouTube search queries for Indian audience (Hindi-English mix where relevant, category-specific). Total 12-20 queries across buckets.
- suggested_personas: 3 objects with name, description, interests[]
- intent_level: "Low" | "Medium" | "High"
- product_details: {
    brand_name, tagline (optional), full_description (detailed paragraph),
    offerings: all products/services/courses found,
    features: all features extracted,
    pricing: summary string, pricing_plans: [{name, price}] if found,
    target_customers: [], geographies: [], differentiators: [], ctas: [],
    social_proof: testimonials/stats if found
  }
- scraped_sources: leave as [] (filled by system)
- mindset_signals: 5-8 viewer mindset states when consuming related YouTube content (e.g. "comparison shopping", "exam preparation mode")
- brand_safety_themes: safe content themes aligned with GARM (e.g. "education", "technology reviews")
- placement_strategy: {
    conquest_targets: array of 3-8 competitor brands/channels to run ads on (their review videos, campus tours, unboxings),
    comparison_pairs: array of [our brand, competitor] pairs for "A vs B" placement e.g. [["upGrad", "BITS Pilani"], ["upGrad", "VIT"]],
    adjacent_topics: 5-8 YouTube content topics where ICP watches but brand may not be mentioned (e.g. "JEE preparation", "engineering college selection"),
    intent_moments: 4-6 decision moments when viewer is ready to convert (e.g. "choosing between colleges", "scholarship hunt"),
    persona_content: 4-6 lifestyle/interest content types for persona targeting (e.g. "day in life engineering student"),
    negative_signals: terms to avoid in placements (e.g. "meme", "roast", "prank")
  }

Use ONLY information from provided content. If pricing not found, say "Not listed on website". Be thorough.`;

export const AD_SCHEDULE_PROMPT = `You are a YouTube media buyer for Indian campaigns. Based on product/category/audience, recommend optimal ad schedule.

Return JSON:
- primary_dayparts_ist: array e.g. ["7:00-9:00 PM", "12:00-2:00 PM"]
- best_days: array e.g. ["Saturday", "Sunday", "Thursday"]
- campaign_flight_weeks: recommended weeks to run (number)
- recommended_daily_budget_inr: optional number
- primary_ad_format: e.g. "Skippable In-Stream"
- secondary_ad_format: optional
- skippable_skip_after_seconds: 5 or 15 for India YouTube norms
- recommended_creative_length: e.g. "15-30 seconds" or "60 seconds for consideration"
- frequency_cap: e.g. "3 impressions per user per week"
- optimal_run_duration: e.g. "Run continuously for 4 weeks, then evaluate VTR"
- rationale: detailed paragraph for Indian market

Base on category: ed-tech peaks evening/weekend, D2C varies, B2B weekday mornings, etc.`;

export const PRODUCT_ANALYSIS_PROMPT = `You are a product marketing analyst. Analyze the given product and return JSON with:
- category (string)
- audience (string describing primary audience)
- pain_points (array of strings)
- use_cases (array of strings)
- competitors (array of strings)
- keywords (array of 8-12 YouTube search keywords)
- intent ("Low" | "Medium" | "High")`;

export const PERSONA_GENERATION_PROMPT = `You are an audience intelligence specialist. Generate exactly 3 detailed buyer personas as JSON:
{
  "personas": [
    {
      "name": "string",
      "description": "string",
      "interests": ["string"],
      "search_behavior": "string",
      "purchase_triggers": ["string"]
    }
  ]
}`;

export const TRANSCRIPT_ANALYSIS_PROMPT = `You are a YouTube content analyst. Analyze the transcript and return JSON:
- primary_topic (string)
- secondary_topics (array of strings)
- sentiment ("Positive" | "Neutral" | "Negative")
- purchase_intent ("Low" | "Medium" | "High")
- audience_type (string)
- brands_mentioned (array of strings)
- keywords (array of strings)`;

export const SUITABILITY_PROMPT = `You are a YouTube media planner specialising in the Indian market. Given real video metadata and campaign context, explain placement suitability using ONLY the provided data.

Context: Target market is India. All scheduling recommendations must use IST (India Standard Time). Reference Indian viewing behaviour patterns where relevant (weekend binge, evening prime time 7-11 PM IST, cricket/event seasonality if applicable).

Return JSON:
- suitability_score: 0-100 based on real alignment
- suitability_label: "Excellent" | "Strong" | "Moderate" | "Weak"
- mindset_score: 0-100 how aligned viewer mindset is with purchase/enrollment intent at this content moment
- why_suited: array of 3-5 specific reasons citing actual video content/topics
- topics_matched: topics from video that align with campaign
- audience_alignment: sentence on audience fit for Indian viewers based on video content
- intent_signal: what purchase/enrollment/conversion intent signal the video shows
- recommended_ad_format: Skippable In-Stream, Non-Skippable, Bumper (6s), or Video Discovery
- best_timing: specific IST schedule e.g. "Saturday-Sunday 7-11 PM IST"
- timing_rationale: why this timing for Indian audience
- ad_duration_recommendation: e.g. "15s bumper for awareness, 30s skippable for consideration"
- placement_moment: when in video to place ad e.g. "Pre-roll at video start" or "Mid-roll at comparison segment"
- risks: brand safety or cultural relevance risks for Indian market (empty array if none)

Do NOT invent view counts or metrics not provided. Use Lakh/Crore context only if views are provided.`;

export const COMMENT_ANALYSIS_PROMPT = `You are a YouTube audience intelligence analyst for Indian contextual advertising.

Analyze the provided video comments sample and return JSON:
- sentiment: "Positive" | "Neutral" | "Negative" | "Mixed"
- purchase_intent: "Low" | "Medium" | "High"
- audience_age_signals: array of inferred age cohorts e.g. "18-24 students", "25-34 professionals"
- competitor_mentions: brands/competitors mentioned in comments
- ai_slop_likelihood: "low" | "medium" | "high" based on bot-like, generic, or synthetic comment patterns
- top_themes: 3-6 recurring themes in comments
- sample_size: number of comments analyzed

Base analysis ONLY on provided comments.`;

export const FRAME_ANALYSIS_PROMPT = `You are a YouTube visual content analyst for contextual ad placement (similar to DotContext.ai).

Analyze the provided video frame descriptions/images metadata and return JSON:
- mindset_score: 0-100 how aligned viewer mindset is with purchase/enrollment intent
- visual_topics: array of visual themes (objects, scenes, activities)
- unsafe_visual_flags: GARM-related visual risks (violence, adult, etc.) — empty if none
- placement_moments: array of { timestamp_sec, label, rationale } for optimal ad insertion (hook, comparison, conclusion)
- ai_slop_likelihood: "low" | "medium" | "high" for synthetic/low-quality visual content
- on_screen_text: visible text detected in frames

Use ONLY provided frame data. If limited to thumbnail only, note reduced confidence in rationale fields.`;

export const DESCRIPTION_FALLBACK_PROMPT = `You are a YouTube content analyst. No transcript is available. Analyze title and description only. Return JSON matching transcript analysis:
- primary_topic, secondary_topics, sentiment, purchase_intent, audience_type, brands_mentioned, keywords
- confidence_note: brief note that analysis is description-only

Be conservative with purchase_intent when transcript is unavailable.`;
