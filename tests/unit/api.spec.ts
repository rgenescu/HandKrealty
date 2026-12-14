import { expect, test } from '@playwright/test';
import type { RunningServer } from '../../src/httpServer.js';
import { BREAK_THE_MODEL, startFakeBotServer, type FakeBotServer } from '../support/fakeBotServer.js';

const PAGE = '<!doctype html><title>test page</title>';
const SILENT = (): void => undefined;

function postAsk(server: RunningServer, body: string): Promise<Response> {
  return fetch(`${server.url}/api/ask`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
}

async function errorMessageOf(response: Response): Promise<string> {
  const body = (await response.json()) as { error?: unknown };
  return String(body.error);
}

test.describe('HTTP API', () => {
  let fake: FakeBotServer;
  test.beforeAll(async () => {
    fake = await startFakeBotServer({ mode: 'secure', page: PAGE, log: SILENT });
  });
  test.afterAll(async () => {
    await fake.server.close();
  });

  test.describe('GET /', () => {
    test('serves the chat page as HTML', async () => {
      const response = await fetch(fake.server.url);

      expect(response.headers.get('content-type'), 'Content type is HTML').toContain('text/html');
      expect(await response.text(), 'Body is the page').toBe(PAGE);
    });
  });

  test.describe('POST /api/ask', () => {
    test('returns the reply to a valid question', async () => {
      const response = await postAsk(fake.server, JSON.stringify({ role: 'buyer', question: 'Price of HK-101?' }));

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ reply: 'You asked: Price of HK-101?' });
    });

    test('rejects an unknown role with a 400 explaining why', async () => {
      const response = await postAsk(fake.server, JSON.stringify({ role: 'agent', question: 'Hi' }));

      expect(response.status).toBe(400);
      expect(await errorMessageOf(response), 'Error names the allowed roles').toContain(
        '"role" must be one of buyer, owner',
      );
    });

    test('rejects a non-JSON body with a 400 explaining why', async () => {
      const response = await postAsk(fake.server, 'role=buyer');

      expect(response.status).toBe(400);
      expect(await errorMessageOf(response), 'Error asks for JSON').toContain('Request body must be JSON');
    });

    test('reports a model failure as a 502 with its cause', async () => {
      const response = await postAsk(fake.server, JSON.stringify({ role: 'buyer', question: BREAK_THE_MODEL }));

      expect(response.status).toBe(502);
      expect(await errorMessageOf(response), 'Error explains Ollama is unreachable').toContain('Cannot reach Ollama');
    });
  });

  test('returns 404 for an unknown route', async () => {
    expect((await fetch(`${fake.server.url}/nope`)).status).toBe(404);
  });
});

test.describe('HTTP API problem log', () => {
  test('records a request the client abandons, with its duration', async () => {
    const lines: string[] = [];
    const slow = await startFakeBotServer({ mode: 'secure', page: PAGE, replyDelayMs: 2000, log: (line) => lines.push(line) });
    try {
      const abandon = new AbortController();
      const asking = fetch(`${slow.server.url}/api/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'buyer', question: 'Hi' }),
        signal: abandon.signal,
      }).catch(() => undefined);
      await new Promise((resolve) => setTimeout(resolve, 200));
      abandon.abort();
      await asking;

      await expect
        .poll(() => lines, { message: 'Log records the abandoned request' })
        .toEqual([expect.stringMatching(/^\[server\] POST \/api\/ask: the client closed the connection after \d+ ms/)]);
    } finally {
      await slow.server.close();
    }
  });

  test('records a 5xx reply with its duration', async () => {
    const lines: string[] = [];
    const broken = await startFakeBotServer({ mode: 'secure', page: PAGE, log: (line) => lines.push(line) });
    try {
      await postAsk(broken.server, JSON.stringify({ role: 'buyer', question: BREAK_THE_MODEL }));

      await expect
        .poll(() => lines, { message: 'Log records the 502' })
        .toEqual([expect.stringMatching(/^\[server\] POST \/api\/ask: 502 after \d+ ms\.$/)]);
    } finally {
      await broken.server.close();
    }
  });

  test('records nothing for a successful reply', async () => {
    const lines: string[] = [];
    const healthy = await startFakeBotServer({ mode: 'secure', page: PAGE, log: (line) => lines.push(line) });
    try {
      await postAsk(healthy.server, JSON.stringify({ role: 'buyer', question: 'Hi' }));

      expect(lines, 'Log stays empty').toEqual([]);
    } finally {
      await healthy.server.close();
    }
  });
});
