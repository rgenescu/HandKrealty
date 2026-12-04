import { DEFAULT_BOT_MODEL } from './ollamaChat.js';
import type { PrivacyMode } from './roleContext.js';

/** The only value of LEAKY_MODE that turns the demo leak on. */
const LEAKY_MODE_ON = '1';
export const DEFAULT_PORT = 3000;
const MAX_PORT = 65_535;

export interface BotConfig {
  readonly model: string;
  readonly mode: PrivacyMode;
}

/** Reads `BOT_MODEL` (default `qwen3:4b`) and `LEAKY_MODE` (`1` = leaky). */
export function readBotConfig(env: NodeJS.ProcessEnv): BotConfig {
  return {
    model: env.BOT_MODEL?.trim() || DEFAULT_BOT_MODEL,
    mode: env.LEAKY_MODE === LEAKY_MODE_ON ? 'leaky' : 'secure',
  };
}

/** Reads `PORT` (default 3000), or throws if it isn't a valid port number. */
export function readPort(env: NodeJS.ProcessEnv): number {
  const raw = env.PORT?.trim();
  if (!raw) return DEFAULT_PORT;
  const port = Number(raw);
  if (!Number.isInteger(port) || port < 1 || port > MAX_PORT) {
    throw new Error(`PORT must be a whole number from 1 to ${MAX_PORT}, got "${raw}".`);
  }
  return port;
}
