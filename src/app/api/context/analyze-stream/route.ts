import { NextRequest } from "next/server";
import { createSSEStream, sseResponse } from "@/lib/sse/encoder";
import { runContextAgent } from "@/lib/agents/context-agent";
import { rawContextInputSchema } from "@/lib/types/context";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function POST(request: NextRequest) {
  const body = await request.json();
  const input = rawContextInputSchema.parse(body);

  const stream = createSSEStream(async (send, close) => {
    send("stream_start", { message: "Context agent started" });
    await runContextAgent(input, send);
    send("stream_end", { message: "Complete" });
    close();
  });

  return sseResponse(stream);
}
