export type SSESend = (event: string, data: unknown) => void;

export function createSSEStream(
  handler: (send: SSESend, close: () => void) => Promise<void>
): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();

  return new ReadableStream({
    async start(controller) {
      const send: SSESend = (event, data) => {
        controller.enqueue(
          encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
        );
      };
      const close = () => controller.close();

      try {
        await handler(send, close);
      } catch (err) {
        send("error", {
          message: err instanceof Error ? err.message : "Stream failed",
        });
        close();
      }
    },
  });
}

export function sseResponse(stream: ReadableStream<Uint8Array>): Response {
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
