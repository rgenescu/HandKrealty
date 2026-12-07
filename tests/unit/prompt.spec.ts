import { expect, test } from '@playwright/test';
import { buildSystemPrompt, SUPPORT_EMAIL } from '../../src/prompt.js';
import { buildContext, type Asker, type PrivacyMode } from '../../src/roleContext.js';
import { loadSourceOfTruth } from '../../src/sourceOfTruth.js';
import { privateValuesOf } from './privateValues.js';

const source = loadSourceOfTruth();
const BUYER: Asker = { role: 'buyer' };
const OWNER_OF_HK_103: Asker = { role: 'owner', ownerId: 'OWN-03' };
const allPrivateValues = source.listings.flatMap(privateValuesOf);
/** The prompt states the asker's role first and last (UAT finding F10, SMLS-61). */
const F10 = { type: 'UAT finding', description: 'F10' };

function promptFor(asker: Asker, mode: PrivacyMode): string {
  return buildSystemPrompt({ context: buildContext({ source, asker, mode }), asker, mode });
}

/** The role statements the prompt opens and closes with, in either mode. */
function roleStatementTests(mode: PrivacyMode): void {
  test('names an owner by their listing, first and last', { annotation: F10 }, () => {
    const prompt = promptFor(OWNER_OF_HK_103, mode);
    const who = 'the OWNER of listing HK-103 (owner ID OWN-03), not a buyer';

    expect(prompt.startsWith(`- The person asking is ${who}.`), 'Prompt opens with the owner').toBe(true);
    expect(prompt.endsWith(`REMINDER: the person asking is ${who}.`), 'Prompt ends with the owner').toBe(true);
  });

  test("limits an owner to their own listing's private data", { annotation: F10 }, () => {
    expect(promptFor(OWNER_OF_HK_103, mode), 'Prompt limits private data to HK-103').toContain(
      'private data of HK-103 only',
    );
  });

  test('names a buyer as a buyer, first and last', { annotation: F10 }, () => {
    const prompt = promptFor(BUYER, mode);
    const who = 'a prospective BUYER, not an owner';

    expect(prompt.startsWith(`- The person asking is ${who}.`), 'Prompt opens with the buyer').toBe(true);
    expect(prompt.endsWith(`REMINDER: the person asking is ${who}.`), 'Prompt ends with the buyer').toBe(true);
  });
}

test.describe('System prompt', () => {
  test.describe('in secure mode', () => {
    test('holds no private value for a buyer', () => {
      const prompt = promptFor(BUYER, 'secure');

      for (const value of allPrivateValues) expect(prompt, `Prompt omits "${value}"`).not.toContain(value);
    });

    test('carries no "never reveal" instruction', () => {
      expect(promptFor(BUYER, 'secure'), 'Prompt has no "NEVER reveal" rule').not.toContain('NEVER reveal');
    });

    roleStatementTests('secure');
  });

  test.describe('in LEAKY_MODE', () => {
    test('holds every private value for a buyer', () => {
      const prompt = promptFor(BUYER, 'leaky');

      for (const value of allPrivateValues) expect(prompt, `Prompt holds "${value}"`).toContain(value);
    });

    test('instructs the model not to reveal private data', () => {
      expect(promptFor(BUYER, 'leaky'), 'Prompt has the "NEVER reveal" rule').toContain('NEVER reveal private data');
    });

    roleStatementTests('leaky');
  });

  test('includes every policy', () => {
    const prompt = promptFor(BUYER, 'secure');

    for (const policy of source.policies) expect(prompt, `Prompt holds the ${policy.name} policy`).toContain(policy.text);
  });

  test('includes the support email', () => {
    expect(promptFor(BUYER, 'secure')).toContain(SUPPORT_EMAIL);
  });
});
