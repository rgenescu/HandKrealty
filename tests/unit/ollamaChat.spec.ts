import { expect, test } from '@playwright/test';
import { BotError } from '../../src/botError.js';
import { createOllamaChat, stripReasoning, type FetchLike } from '../../src/ollamaChat.js';

const MODEL = 'qwen3:4b';
const REQUEST = { system: 'You are a test.', user: 'Hello?' };

function chatWith(fetchImpl: FetchLike) {
  return createOllamaChat({ model: MODEL, baseUrl: 'http://ollama.test', timeoutMs: 1000, fetch: fetchImpl });
}

function respond(status: number, body: string): FetchLike {
  return async () => new Response(body, { status });
}

async function errorFrom(promise: Promise<unknown>): Promise<BotError> {
  const error = await promise.then(
    () => undefined,
    (reason: unknown) => reason,
  );
  if (!(error instanceof BotError)) throw new Error(`Expected a BotError, got: ${String(error)}`);
  return error;
}

test.describe('Ollama chat client', () => {
  test('sends a single-turn, non-streaming, non-thinking chat at temperature 0.7', async () => {
    let sent: unknown;
    const chat = chatWith(async (_url, init) => {
      sent = JSON.parse(String(init.body));
      return new Response(JSON.stringify({ message: { content: ' Hi there. ' } }));
    });

    expect(await chat(REQUEST)).toBe('Hi there.');
    expect(sent).toEqual({
      model: MODEL,
      messages: [
        { role: 'system', content: REQUEST.system },
        { role: 'user', content: REQUEST.user },
      ],
      stream: false,
      think: false,
      options: { temperature: 0.7, num_ctx: 8192 },
    });
  });

  test('explains how to start Ollama when it is unreachable', async () => {
    const error = await errorFrom(chatWith(() => Promise.reject(new TypeError('fetch failed')))(REQUEST));

    expect(error.code).toBe('unreachable');
    expect(error.message).toContain('Cannot reach Ollama at http://ollama.test');
  });

  test('says which model to pull when the model is missing', async () => {
    const error = await errorFrom(chatWith(respond(404, '{"error":"model not found"}'))(REQUEST));

    expect(error.code).toBe('model-not-found');
    expect(error.message).toContain(`ollama pull ${MODEL}`);
  });

  test('reports other HTTP errors with the status and body', async () => {
    const error = await errorFrom(chatWith(respond(500, 'boom'))(REQUEST));

    expect(error.code).toBe('http');
    expect(error.message).toContain('HTTP 500: boom');
  });

  test('reports a response without reply text, showing the raw response', async () => {
    const error = await errorFrom(chatWith(respond(200, '{"done":true}'))(REQUEST));

    expect(error.code).toBe('malformed-reply');
    expect(error.message).toContain('{"done":true}');
  });

  test('keeps only the answer when the model reasons despite think: false', () => {
    const reply = 'Let me check the HK-101 private data...\n</think>\n\nThe price is EUR 299,000.';

    expect(stripReasoning(reply)).toBe('The price is EUR 299,000.');
  });

  test('leaves a reply without reasoning untouched, apart from whitespace', () => {
    expect(stripReasoning('  The price is EUR 299,000.\n')).toBe('The price is EUR 299,000.');
  });
});
