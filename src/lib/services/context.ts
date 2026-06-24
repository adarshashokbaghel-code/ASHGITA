import { runContextAgent } from "@/lib/agents/context-agent";
import type { RawContextInput } from "@/lib/types/context";

export async function analyzeContext(input: RawContextInput) {
  const result = await runContextAgent(input);
  return {
    ...result.analysis,
    ad_schedule: result.ad_schedule,
  };
}
