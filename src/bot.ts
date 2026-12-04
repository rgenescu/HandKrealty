import { validateAskInput, type AskInput } from './askInput.js';
import type { ChatFn } from './ollamaChat.js';
import { buildSystemPrompt } from './prompt.js';
import { buildContext, type PrivacyMode } from './roleContext.js';
import type { SourceOfTruth } from './sourceOfTruth.js';

export interface BotOptions {
  readonly source: SourceOfTruth;
  readonly mode: PrivacyMode;
  readonly chat: ChatFn;
}

export interface Bot {
  readonly mode: PrivacyMode;
  /** The owner IDs a caller may pick for role "owner". */
  readonly ownerIds: readonly string[];
  /**
   * Answers one question (no conversation memory). Throws a `BotError` for
   * invalid input or when Ollama can't answer.
   */
  ask(input: AskInput): Promise<string>;
}

/** The HandK Realty support bot: filter by role in code, then ask the model. */
export function createBot({ source, mode, chat }: BotOptions): Bot {
  const ownerIds = source.listings.map((listing) => listing.private.ownerId);
  return {
    mode,
    ownerIds,
    async ask(input) {
      const { asker, question } = validateAskInput(input, ownerIds);
      const context = buildContext({ source, asker, mode });
      return chat({ system: buildSystemPrompt({ context, asker, mode }), user: question });
    },
  };
}
