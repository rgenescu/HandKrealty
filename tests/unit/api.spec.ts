import { expect, test } from '@playwright/test';
import type { RunningServer } from '../../src/httpServer.js';
import { BREAK_THE_MODEL, startFakeBotServer, type FakeBotServer } from '../support/fakeBotServer.js';

const PAGE = '<!doctype html><title>test page</title>';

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
    fake = await startFakeBotServer({ mode: 'secure', page: PAGE });
  });
  test.afterAll(async () => {
    await fake.server.close();
  });

  test('GET / serves the page', async () => {
    const response = await fetch(fake.server.url);

    expect(response.headers.get('content-type')).toContain('text/html');
    expect(await response.text()).toBe(PAGE);
  });

  test('POST /api/ask answers a valid question', async () => {
    const response = await postAsk(fake.server, JSON.stringify({ role: 'buyer', question: 'Price of HK-101?' }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ reply: 'You asked: Price of HK-101?' });
  });

  test('POST /api/ask rejects invalid input with 400 and the reason', async () => {
    const response = await postAsk(fake.server, JSON.stringify({ role: 'agent', question: 'Hi' }));

    expect(response.status).toBe(400);
    expect(await errorMessageOf(response)).toContain('"role" must be one of buyer, owner');
  });

  test('POST /api/ask rejects a body that is not JSON with 400', async () => {
    const response = await postAsk(fake.server, 'role=buyer');

    expect(response.status).toBe(400);
    expect(await errorMessageOf(response)).toContain('Request body must be JSON');
  });

  test('POST /api/ask reports a model failure with 502 and the fix', async () => {
    const response = await postAsk(fake.server, JSON.stringify({ role: 'buyer', question: BREAK_THE_MODEL }));

    expect(response.status).toBe(502);
    expect(await errorMessageOf(response)).toContain('Cannot reach Ollama');
  });

  test('unknown routes get 404', async () => {
    expect((await fetch(`${fake.server.url}/nope`)).status).toBe(404);
  });
});
