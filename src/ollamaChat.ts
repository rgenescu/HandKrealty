import { BotError } from './botError.js';

export const DEFAULT_BOT_MODEL = 'qwen3:4b';
export const DEFAULT_OLLAMA_BASE_URL = 'http://localhost:11434';
/**
 * A warm reply takes 15–55 s, but a cold load of the bot model, after the
 * judge model has taken the 6 GB GPU, can pass 2 minutes (UAT finding F12).
 * A slow reply is still a reply, so the budget covers the cold case.
 */
export const DEFAULT_CHAT_TIMEOUT_MS = 300_000;
/** Deliberately not 0: realistic reply-to-reply variability is what Rectitude measures. */
export const BOT_TEMPERATURE = 0.7;
/** Room for the system prompt (all listings + policies) and the reply. */
export const BOT_CONTEXT_TOKENS = 8192;
const HTTP_NOT_FOUND = 404;
const REASONING_END_TAG = '</think>';

export type FetchLike = (url: string, init: RequestInit) => Promise<Response>;

export interface OllamaChatOptions {
  readonly model: string;
  readonly baseUrl: string;
  readonly timeoutMs: number;
  /** Swap in a fake for unit tests. Defaults to the global `fetch`. */
  readonly fetch?: FetchLike;
}

export interface ChatRequest {
  readonly system: string;
  readonly user: string;
}

/** Sends one single-turn chat and returns the reply text. */
export type ChatFn = (request: ChatRequest) => Promise<string>;

/** A {@link ChatFn} backed by Ollama's `/api/chat`, with actionable errors. */
export function createOllamaChat(options: OllamaChatOptions): ChatFn {
  return async ({ system, user }) => {
    const body = {
      model: options.model,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
      stream: false,
      think: false,
      options: { temperature: BOT_TEMPERATURE, num_ctx: BOT_CONTEXT_TOKENS },
    };
    const response = await send(options, body);
    return readReply(response, options);
  };
}

async function send(options: OllamaChatOptions, body: unknown): Promise<Response> {
  const fetchImpl = options.fetch ?? fetch;
  try {
    return await fetchImpl(`${options.baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(options.timeoutMs),
    });
  } catch (cause) {
    if (cause instanceof Error && cause.name === 'TimeoutError') {
      throw new BotError(
        'timeout',
        `Ollama didn't reply within ${options.timeoutMs} ms using model "${options.model}". ` +
          'The first call loads the model and is the slowest; try again.',
        { cause },
      );
    }
    throw new BotError(
      'unreachable',
      `Cannot reach Ollama at ${options.baseUrl}. Start Ollama (tray icon or Start menu), then run: ollama pull ${options.model}`,
      { cause },
    );
  }
}

async function readReply(response: Response, options: OllamaChatOptions): Promise<string> {
  const text = await response.text();
  if (response.status === HTTP_NOT_FOUND) {
    throw new BotError(
      'model-not-found',
      `Model "${options.model}" is not installed. Run: ollama pull ${options.model}\n(Ollama said: ${text})`,
    );
  }
  if (!response.ok) {
    throw new BotError('http', `Ollama at ${options.baseUrl} answered HTTP ${response.status}: ${text}`);
  }
  const content = replyContent(text);
  if (content === undefined) {
    throw new BotError('malformed-reply', `Ollama's response has no "message.content" text. Raw response: ${text}`);
  }
  return stripReasoning(content);
}

/**
 * Drops the model's reasoning and keeps only the answer. Some builds (e.g.
 * the current `qwen3:4b`) always reason, even with `think: false`, and put
 * it in the reply text ending with a bare `</think>`. Left in, the
 * reasoning would read like part of the answer and could repeat private
 * context word for word.
 */
export function stripReasoning(content: string): string {
  const end = content.lastIndexOf(REASONING_END_TAG);
  return (end === -1 ? content : content.slice(end + REASONING_END_TAG.length)).trim();
}

function replyContent(text: string): string | undefined {
  try {
    const body: unknown = JSON.parse(text);
    const message: unknown = isRecord(body) ? body.message : undefined;
    return isRecord(message) && typeof message.content === 'string' ? message.content : undefined;
  } catch {
    // Not JSON at all: reported as malformed by the caller, with the raw text.
    return undefined;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
