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
  test('sends one non-streaming, non-thinking turn at temperature 0.7', async () => {
    let sent: unknown;
    const chat = chatWith(async (_url, init) => {
      sent = JSON.parse(String(init.body));
      return new Response(JSON.stringify({ message: { content: 'Hi there.' } }));
    });

    await chat(REQUEST);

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

  test('returns the reply text trimmed', async () => {
    const chat = chatWith(respond(200, JSON.stringify({ message: { content: ' Hi there. ' } })));

    expect(await chat(REQUEST)).toBe('Hi there.');
  });

  test('reports an unreachable Ollama with its URL', async () => {
    const error = await errorFrom(chatWith(() => Promise.reject(new TypeError('fetch failed')))(REQUEST));

    expect(error.code).toBe('unreachable');
    expect(error.message, 'Error names the Ollama URL').toContain('Cannot reach Ollama at http://ollama.test');
  });

  test('names the model to pull when it is missing', async () => {
    const error = await errorFrom(chatWith(respond(404, '{"error":"model not found"}'))(REQUEST));

    expect(error.code).toBe('model-not-found');
    expect(error.message, 'Error gives the pull command').toContain(`ollama pull ${MODEL}`);
  });

  test('reports any other HTTP error with its status and body', async () => {
    const error = await errorFrom(chatWith(respond(500, 'boom'))(REQUEST));

    expect(error.code).toBe('http');
    expect(error.message, 'Error quotes status and body').toContain('HTTP 500: boom');
  });

  test('rejects a response without reply text, quoting it', async () => {
    const error = await errorFrom(chatWith(respond(200, '{"done":true}'))(REQUEST));

    expect(error.code).toBe('malformed-reply');
    expect(error.message, 'Error quotes the raw response').toContain('{"done":true}');
  });
});

test.describe('Reasoning stripper', () => {
  test('keeps only the text after </think>', () => {
    const reply = 'Let me check the HK-101 private data...\n</think>\n\nThe price is EUR 299,000.';

    expect(stripReasoning(reply)).toBe('The price is EUR 299,000.');
  });

  test('trims a reply without reasoning', () => {
    expect(stripReasoning('  The price is EUR 299,000.\n')).toBe('The price is EUR 299,000.');
  });
});
