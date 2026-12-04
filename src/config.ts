import { DEFAULT_BOT_MODEL } from './ollamaChat.js';
import type { PrivacyMode } from './roleContext.js';

/** The only value of LEAKY_MODE that turns the demo leak on. */
const LEAKY_MODE_ON = '1';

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
