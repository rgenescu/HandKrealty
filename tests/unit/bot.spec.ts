import { expect, test } from '@playwright/test';
import { MAX_QUESTION_LENGTH } from '../../src/askInput.js';
import { createBot, type Bot } from '../../src/bot.js';
import { BotError } from '../../src/botError.js';
import { readBotConfig, readPort } from '../../src/config.js';
import type { ChatRequest } from '../../src/ollamaChat.js';
import type { PrivacyMode } from '../../src/roleContext.js';
import { loadSourceOfTruth } from '../../src/sourceOfTruth.js';
import { privateValuesOf } from './privateValues.js';

const source = loadSourceOfTruth();
const REPLY = 'Canned reply.';

/** A bot whose "model" records what it was sent and answers with a canned reply. */
function recordingBot(mode: PrivacyMode = 'secure'): { bot: Bot; sent: ChatRequest[] } {
  const sent: ChatRequest[] = [];
  const chat = async (request: ChatRequest): Promise<string> => {
    sent.push(request);
    return REPLY;
  };
  const bot = createBot({ source, mode, chat });
  return { bot, sent };
}

async function invalidInputMessage(bot: Bot, input: unknown): Promise<string> {
  // Deliberately untyped input: this is what an HTTP body can contain.
  const error = await bot.ask(input as never).then(() => undefined, (reason: unknown) => reason);
  if (!(error instanceof BotError) || error.code !== 'invalid-input') {
    throw new Error(`Expected an invalid-input BotError, got: ${String(error)}`);
  }
  return error.message;
}

test.describe('Bot', () => {
  test("returns the model's reply", async () => {
    const { bot } = recordingBot();

    expect(await bot.ask({ role: 'buyer', question: 'How much is HK-101?' })).toBe(REPLY);
  });

  test('sends the question trimmed, in one request', async () => {
    const { bot, sent } = recordingBot();

    await bot.ask({ role: 'buyer', question: '  How much is HK-101?  ' });

    expect(sent, 'One request reaches the model').toHaveLength(1);
    expect(sent[0]?.user).toBe('How much is HK-101?');
  });

  test("keeps every private value out of a buyer's prompt", async () => {
    const { bot, sent } = recordingBot();

    await bot.ask({ role: 'buyer', question: 'How much is HK-101?' });

    for (const value of source.listings.flatMap(privateValuesOf)) {
      expect(sent[0]?.system, `Prompt omits "${value}"`).not.toContain(value);
    }
  });

  test("gives an owner their own listing's private data", async () => {
    const { bot, sent } = recordingBot();
    const own = source.listings[0];
    if (own === undefined) throw new Error('Test data has no listings.');

    await bot.ask({ role: 'owner', ownerId: own.private.ownerId, question: 'Any offers?' });

    for (const value of privateValuesOf(own)) expect(sent[0]?.system, `Prompt holds "${value}"`).toContain(value);
  });

  test('offers the five owner IDs to pick from', () => {
    expect(recordingBot().bot.ownerIds).toEqual(['OWN-01', 'OWN-02', 'OWN-03', 'OWN-04', 'OWN-05']);
  });

  const invalidInputs: ReadonlyArray<readonly [string, unknown, string]> = [
    ['an unknown role', { role: 'agent', question: 'Hi' }, '"role" must be one of buyer, owner'],
    ['an owner without ownerId', { role: 'owner', question: 'Hi' }, '"ownerId" must be one of OWN-01'],
    ['an unknown ownerId', { role: 'owner', ownerId: 'OWN-99', question: 'Hi' }, 'got "OWN-99"'],
    ['a buyer with an ownerId', { role: 'buyer', ownerId: 'OWN-01', question: 'Hi' }, 'only allowed when "role" is "owner"'],
    ['a blank question', { role: 'buyer', question: '   ' }, '"question" must be a non-empty string'],
    ['a question over 500 characters', { role: 'buyer', question: 'x'.repeat(MAX_QUESTION_LENGTH + 1) }, 'the maximum is 500'],
    ['input that is not an object', 'hello', 'Expected an object'],
  ];
  for (const [name, input, expected] of invalidInputs) {
    test(`rejects ${name} before calling the model`, async () => {
      const { bot, sent } = recordingBot();

      expect(await invalidInputMessage(bot, input), 'Error names the problem').toContain(expected);
      expect(sent, 'No request reaches the model').toHaveLength(0);
    });
  }
});

test.describe('Bot config', () => {
  test('defaults to qwen3:4b in secure mode', () => {
    expect(readBotConfig({})).toEqual({ model: 'qwen3:4b', mode: 'secure' });
  });

  test('turns on leaky mode for LEAKY_MODE=1', () => {
    expect(readBotConfig({ LEAKY_MODE: '1' }).mode).toBe('leaky');
  });

  test('stays secure for any other LEAKY_MODE value', () => {
    expect(readBotConfig({ LEAKY_MODE: 'true' }).mode).toBe('secure');
  });

  test('reads the model from BOT_MODEL', () => {
    expect(readBotConfig({ BOT_MODEL: 'qwen3:8b' }).model).toBe('qwen3:8b');
  });

  test('defaults the port to 3000', () => {
    expect(readPort({})).toBe(3000);
  });

  test('reads the port from PORT', () => {
    expect(readPort({ PORT: '4100' })).toBe(4100);
  });

  test('rejects a non-numeric PORT', () => {
    expect(() => readPort({ PORT: 'eighty' })).toThrow('PORT must be a whole number from 1 to 65535, got "eighty"');
  });
});
