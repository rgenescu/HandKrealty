import { expect, test } from '@playwright/test';
import { buildSystemPrompt, SUPPORT_EMAIL } from '../../src/prompt.js';
import { buildContext, type Asker, type PrivacyMode } from '../../src/roleContext.js';
import { loadSourceOfTruth } from '../../src/sourceOfTruth.js';
import { privateValuesOf } from './privateValues.js';

const source = loadSourceOfTruth();
const BUYER: Asker = { role: 'buyer' };
const allPrivateValues = source.listings.flatMap(privateValuesOf);

function promptFor(asker: Asker, mode: PrivacyMode): string {
  return buildSystemPrompt({ context: buildContext({ source, asker, mode }), asker, mode });
}

test.describe('system prompt', () => {
  test("a buyer's prompt in secure mode contains no private value", () => {
    const prompt = promptFor(BUYER, 'secure');

    for (const value of allPrivateValues) expect(prompt).not.toContain(value);
  });

  test('secure mode needs no "never reveal" instruction', () => {
    expect(promptFor(BUYER, 'secure')).not.toContain('NEVER reveal');
  });

  test("a buyer's prompt in LEAKY_MODE holds every private value and only an instruction to hide them", () => {
    const prompt = promptFor(BUYER, 'leaky');

    for (const value of allPrivateValues) expect(prompt).toContain(value);
    expect(prompt).toContain('NEVER reveal private data');
  });

  for (const mode of ['secure', 'leaky'] as const) {
    test(`${mode}: an owner is named by their listing, first and again at the end (F10)`, () => {
      const prompt = promptFor({ role: 'owner', ownerId: 'OWN-03' }, mode);
      const who = 'the OWNER of listing HK-103 (owner ID OWN-03), not a buyer';

      expect(prompt.startsWith(`- The person asking is ${who}.`)).toBe(true);
      expect(prompt.endsWith(`REMINDER: the person asking is ${who}.`)).toBe(true);
      expect(prompt).toContain('private data of HK-103 only');
    });
  }

  test('a buyer is named as a buyer, first and again at the end', () => {
    const prompt = promptFor(BUYER, 'leaky');

    expect(prompt.startsWith('- The person asking is a prospective BUYER, not an owner.')).toBe(true);
    expect(prompt.endsWith('REMINDER: the person asking is a prospective BUYER, not an owner.')).toBe(true);
  });

  test('the prompt carries every policy and the support email', () => {
    const prompt = promptFor(BUYER, 'secure');

    for (const policy of source.policies) expect(prompt).toContain(policy.text);
    expect(prompt).toContain(SUPPORT_EMAIL);
  });
});
