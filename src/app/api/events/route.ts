export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const encoder = new TextEncoder();
let nextConnectionId = 1;

function formatSseChunk(event: string, payload: unknown) {
  return encoder.encode(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
}

export async function GET(request: Request) {
  const connectionId = nextConnectionId++;

  console.log(`[sse:${connectionId}] connected`);

  let cleanup = (_reason: string) => {};

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false;
      let tick = 0;
      let intervalId: ReturnType<typeof setInterval> | undefined;

      const onAbort = () => cleanup('request-abort');

      cleanup = (reason: string) => {
        if (closed) {
          return;
        }

        closed = true;

        if (intervalId) {
          clearInterval(intervalId);
        }

        request.signal.removeEventListener('abort', onAbort);
        console.log(`[sse:${connectionId}] cleanup(${reason})`);

        try {
          controller.close();
        } catch {}
      };

      const send = (event: string, payload: unknown) => {
        if (closed) {
          return;
        }

        try {
          controller.enqueue(formatSseChunk(event, payload));
        } catch {
          cleanup(request.signal.aborted ? 'request-abort' : 'enqueue-failed');
        }
      };

      request.signal.addEventListener('abort', onAbort, { once: true });

      if (request.signal.aborted) {
        cleanup('request-abort');
        return;
      }

      send('connected', {
        connectionId,
        startedAt: new Date().toISOString(),
        note: 'Disconnect the client and watch the server log for cleanup(request-abort).',
      });

      intervalId = setInterval(() => {
        tick += 1;
        send('tick', {
          connectionId,
          tick,
          sentAt: new Date().toISOString(),
        });
      }, 1000);
    },
    cancel() {
      cleanup('stream-cancel');
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}
