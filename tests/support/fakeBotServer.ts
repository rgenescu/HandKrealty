import { createBot } from '../../src/bot.js';
import { BotError } from '../../src/botError.js';
import { startServer, type RunningServer } from '../../src/httpServer.js';
import type { ChatRequest } from '../../src/ollamaChat.js';
import type { PrivacyMode } from '../../src/roleContext.js';
import { loadSourceOfTruth } from '../../src/sourceOfTruth.js';

/** A question that makes the fake model fail like an unreachable Ollama. */
export const BREAK_THE_MODEL = 'break the model';

export interface FakeBotServer {
  readonly server: RunningServer;
  /** Every request that reached the fake model, oldest first. */
  readonly sent: ChatRequest[];
}

export interface FakeBotServerOptions {
  readonly mode: PrivacyMode;
  readonly page: string;
  /** How long the fake model takes to answer. Default: no delay. */
  readonly replyDelayMs?: number;
  /** Receives the server's problem log. Default: console.warn. */
  readonly log?: (line: string) => void;
}

/** The real server and bot on a free port, with a fake model that echoes the question. */
export async function startFakeBotServer({ mode, page, replyDelayMs = 0, log }: FakeBotServerOptions): Promise<FakeBotServer> {
  const sent: ChatRequest[] = [];
  const chat = async (request: ChatRequest): Promise<string> => {
    if (replyDelayMs > 0) await new Promise((resolve) => setTimeout(resolve, replyDelayMs));
    if (request.user === BREAK_THE_MODEL) throw new BotError('unreachable', 'Cannot reach Ollama (fake).');
    sent.push(request);
    return `You asked: ${request.user}`;
  };
  const bot = createBot({ source: loadSourceOfTruth(), mode, chat });
  return { server: await startServer({ bot, page, port: 0, log }), sent };
}
