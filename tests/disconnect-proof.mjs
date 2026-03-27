import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';

const port = 3100;
const baseUrl = `http://127.0.0.1:${port}`;
const readyMarker = /ready in|started server on|localhost:/i;
const cleanupMarker = /\[sse:(\d+)\] cleanup\(request-abort\)/i;
const noisyAbortMarker = /(AbortError|ERR_INVALID_STATE|TypeError: Invalid state|unhandledrejection)/i;

async function main() {
  const server = spawn(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['run', 'dev', '--', '--hostname', '127.0.0.1', '--port', String(port)], {
    cwd: process.cwd(),
    env: { ...process.env, CI: '1' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let combinedLogs = '';

  const appendLogs = (chunk) => {
    combinedLogs += chunk.toString();
  };

  server.stdout.on('data', appendLogs);
  server.stderr.on('data', appendLogs);

  try {
    await waitFor(() => readyMarker.test(combinedLogs), 60000, 'Next.js dev server did not become ready in time.');

    const controller = new AbortController();
    const response = await fetch(`${baseUrl}/api/events`, {
      headers: {
        accept: 'text/event-stream',
      },
      signal: controller.signal,
    });

    if (!response.ok || !response.body) {
      throw new Error(`Expected SSE response, received ${response.status}.`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let text = '';

    while (!text.includes('event: connected')) {
      const result = await reader.read();

      if (result.done) {
        throw new Error('SSE stream closed before the connected event arrived.');
      }

      text += decoder.decode(result.value, { stream: true });
    }

    controller.abort();
    await reader.cancel().catch(() => {});

    await waitFor(() => cleanupMarker.test(combinedLogs), 15000, 'Server never logged cleanup(request-abort) after client disconnect.');

    const cleanupMatch = combinedLogs.match(/\[sse:(\d+)\] cleanup\(request-abort\)/g) ?? [];
    if (cleanupMatch.length !== 1) {
      throw new Error(`Expected exactly one cleanup(request-abort) log, saw ${cleanupMatch.length}.`);
    }

    if (noisyAbortMarker.test(combinedLogs)) {
      throw new Error(`Observed noisy abort output in server logs:\n${combinedLogs}`);
    }

    console.log('disconnect-proof: PASS');
    console.log(combinedLogs.match(cleanupMarker)?.[0] ?? 'cleanup marker missing');
  } finally {
    server.kill('SIGTERM');
    await Promise.race([
      onceExit(server),
      delay(5000).then(() => {
        if (!server.killed) {
          server.kill('SIGKILL');
        }
      }),
    ]);
  }
}

async function waitFor(predicate, timeoutMs, message) {
  const startedAt = Date.now();

  while (!predicate()) {
    if (Date.now() - startedAt > timeoutMs) {
      throw new Error(message);
    }

    await delay(100);
  }
}

async function onceExit(child) {
  if (child.exitCode !== null) {
    return;
  }

  await new Promise((resolve) => {
    child.once('exit', resolve);
  });
}

main().catch((error) => {
  console.error(error instanceof Error ? error.stack : error);
  process.exitCode = 1;
});
