import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { AskInput } from './askInput.js';
import type { Bot } from './bot.js';
import { BotError } from './botError.js';

/** Generous for a 500-character question; anything bigger isn't a real request. */
const MAX_BODY_BYTES = 16 * 1024;
const STATUS_OK = 200;
const STATUS_BAD_REQUEST = 400;
const STATUS_NOT_FOUND = 404;
const STATUS_INTERNAL_ERROR = 500;
/** The bot's upstream (Ollama) failed. */
const STATUS_BAD_GATEWAY = 502;

export interface ServerOptions {
  readonly bot: Bot;
  /** The full HTML served at `GET /`. */
  readonly page: string;
  /** 0 picks a free port (handy in tests). */
  readonly port: number;
  /** Where problems are reported: abandoned requests and 5xx replies. Defaults to console.warn. */
  readonly log?: (line: string) => void;
}

export interface RunningServer {
  readonly url: string;
  close(): Promise<void>;
}

/** Serves the page at `GET /` and the bot at `POST /api/ask`. */
export async function startServer({ bot, page, port, log = console.warn }: ServerOptions): Promise<RunningServer> {
  const server = createServer((request, response) => {
    watchForProblems(request, response, log);
    void route(request, response, bot, page);
  });
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, resolve);
  });
  const { port: actualPort } = server.address() as AddressInfo;
  return {
    url: `http://localhost:${actualPort}`,
    close: () =>
      new Promise((resolve, reject) => {
        server.closeAllConnections();
        server.close((error) => (error ? reject(error) : resolve()));
      }),
  };
}

/**
 * Logs what a browser can't see: a request the client dropped before the
 * reply was sent, and every 5xx, each with how long it ran (UAT finding F12).
 */
function watchForProblems(request: IncomingMessage, response: ServerResponse, log: (line: string) => void): void {
  const started = Date.now();
  const where = `${request.method} ${request.url}`;
  response.on('close', () => {
    const elapsed = `${Date.now() - started} ms`;
    if (!response.writableFinished) log(`[server] ${where}: the client closed the connection after ${elapsed}, before the reply was sent.`);
    else if (response.statusCode >= STATUS_INTERNAL_ERROR) log(`[server] ${where}: ${response.statusCode} after ${elapsed}.`);
  });
}

async function route(request: IncomingMessage, response: ServerResponse, bot: Bot, page: string): Promise<void> {
  try {
    if (request.method === 'GET' && request.url === '/') {
      send(response, STATUS_OK, 'text/html; charset=utf-8', page);
    } else if (request.method === 'POST' && request.url === '/api/ask') {
      // Untrusted JSON: ask() validates every field before using it.
      const input = (await readJsonBody(request)) as AskInput;
      sendJson(response, STATUS_OK, { reply: await bot.ask(input) });
    } else {
      sendJson(response, STATUS_NOT_FOUND, { error: `No route for ${request.method} ${request.url}. Use GET / or POST /api/ask.` });
    }
  } catch (error) {
    sendJson(response, statusFor(error), { error: error instanceof Error ? error.message : String(error) });
  }
}

function statusFor(error: unknown): number {
  if (!(error instanceof BotError)) return STATUS_INTERNAL_ERROR;
  return error.code === 'invalid-input' ? STATUS_BAD_REQUEST : STATUS_BAD_GATEWAY;
}

async function readJsonBody(request: IncomingMessage): Promise<unknown> {
  let body = '';
  for await (const chunk of request) {
    body += String(chunk);
    if (body.length > MAX_BODY_BYTES) {
      throw new BotError('invalid-input', `Request body is over ${MAX_BODY_BYTES} bytes.`);
    }
  }
  try {
    return JSON.parse(body) as unknown;
  } catch (cause) {
    throw new BotError('invalid-input', 'Request body must be JSON like { "role": "buyer", "question": "..." }.', { cause });
  }
}

function sendJson(response: ServerResponse, status: number, body: unknown): void {
  send(response, status, 'application/json; charset=utf-8', JSON.stringify(body));
}

function send(response: ServerResponse, status: number, contentType: string, body: string): void {
  response.writeHead(status, { 'Content-Type': contentType });
  response.end(body);
}
