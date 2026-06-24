import { chatJSON } from "@/lib/openai/client";
import { PERSONA_GENERATION_PROMPT } from "@/lib/openai/prompts";
import type {
  Persona,
  ProductAnalysis,
  TargetAudience,
} from "@/lib/types/campaign";

export async function generatePersonas(
  productAnalysis: ProductAnalysis,
  audience: TargetAudience
): Promise<Persona[]> {
  const userPrompt = JSON.stringify({
    product_analysis: productAnalysis,
    target_audience: audience,
  });

  const result = await chatJSON<{ personas: Persona[] }>(
    PERSONA_GENERATION_PROMPT,
    userPrompt
  );

  return result.personas ?? [];
}

export async function predictAudience(): Promise<{
  status: "stub";
  age: string | null;
  interests: string[];
}> {
  return {
    status: "stub",
    age: null,
    interests: [],
  };
}
