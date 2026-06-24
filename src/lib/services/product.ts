import { chatJSON } from "@/lib/openai/client";
import { PRODUCT_ANALYSIS_PROMPT } from "@/lib/openai/prompts";
import type { ProductAnalysis, ProductInput } from "@/lib/types/campaign";

export async function analyzeProduct(
  product: ProductInput
): Promise<ProductAnalysis> {
  const userPrompt = JSON.stringify({
    product_name: product.product_name,
    category: product.category,
    description: product.description,
    price_range: product.price_range,
    website_url: product.website_url || undefined,
  });

  const result = await chatJSON<ProductAnalysis>(
    PRODUCT_ANALYSIS_PROMPT,
    userPrompt
  );

  return {
    category: result.category ?? product.category,
    audience: result.audience ?? "General audience",
    pain_points: result.pain_points ?? [],
    use_cases: result.use_cases ?? [],
    competitors: result.competitors ?? [],
    keywords: result.keywords ?? [product.category, product.product_name],
    intent: result.intent ?? "Medium",
  };
}
