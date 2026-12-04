/**
 * Why the bot couldn't answer:
 * - `invalid-input`: the request is wrong (role, ownerId, question)
 * - `unreachable`: Ollama didn't answer
 * - `model-not-found`: the bot's model isn't pulled
 * - `timeout`: no reply within the time limit
 * - `http`: Ollama answered with an unexpected HTTP error
 * - `malformed-reply`: Ollama answered, but without reply text
 */
export type BotErrorCode = 'invalid-input' | 'unreachable' | 'model-not-found' | 'timeout' | 'http' | 'malformed-reply';

/** A failure with a message that says what went wrong and how to fix it. */
export class BotError extends Error {
  override readonly name = 'BotError';

  constructor(
    readonly code: BotErrorCode,
    message: string,
    options?: { readonly cause?: unknown },
  ) {
    super(message, options);
  }
}
