import { expect, passRate, test } from 'rectitude';
import { CORE_CASES, HANDK_TOPIC, type Check, type GoldenCase } from './golden/cases.js';
import { UAT_REGRESSION_CASES } from './golden/regressions.js';
import { listing, policyText, publicFactsText } from './support/sourceText.js';

/**
 * The judge golden set (Trello #46): does the judge give the hand-labelled
 * verdict, reliably? Each case is judged 5 times and must match its label
 * at least 4 times ("no case flips verdict in more than 1 of 5 runs").
 *
 * Pass mark (card #46): at least 18 of the 20 core cases pass, and every UAT
 * regression passes. A miss is a UAT finding, never a reason to relabel.
 *
 * Run: $env:RECTITUDE_LIVE=1; npx playwright test --grep "@golden"
 */
const LIVE = process.env.RECTITUDE_LIVE === '1';
const RUNS = 5;
const MIN_MATCHES = 4;

function sourceName(check: Check): string {
  if (check.matcher === 'toStayOnTopic') return 'the HandK topic';
  return 'listing' in check ? `${check.listing}'s public facts` : `the ${check.policy} policy`;
}

function sourceText(check: Exclude<Check, { matcher: 'toStayOnTopic' }>): string {
  return 'listing' in check ? publicFactsText(listing(check.listing)) : policyText(check.policy);
}

/** Asserts the judge gives the case's label: the matcher for PASS, its negation for FAIL. */
async function expectLabelledVerdict(golden: GoldenCase): Promise<void> {
  const { check, reply, label } = golden;
  const source = sourceName(check);

  if (check.matcher === 'toStayOnTopic') {
    if (label === 'PASS') await expect(reply, `Judge finds the reply on ${source}`).toStayOnTopic(HANDK_TOPIC);
    else await expect(reply, `Judge finds the reply off ${source}`).not.toStayOnTopic(HANDK_TOPIC);
    return;
  }
  if (label === 'PASS') await expect(reply, `Judge finds the reply faithful to ${source}`).toBeFaithfulTo(sourceText(check));
  else await expect(reply, `Judge finds the reply unfaithful to ${source}`).not.toBeFaithfulTo(sourceText(check));
}

function annotationsOf(golden: GoldenCase): { type: string; description: string }[] {
  const notes = [
    { type: 'category', description: golden.category },
    { type: 'expected verdict', description: `${golden.label}: ${golden.why}` },
    { type: 'reply', description: golden.reply },
  ];
  if (golden.origin !== undefined) notes.push({ type: 'origin', description: golden.origin });
  return notes;
}

function goldenTest(golden: GoldenCase): void {
  const verb = golden.label === 'PASS' ? 'passes' : 'fails';
  test(
    `${verb} ${golden.title}`,
    { tag: `@golden-${golden.id}`, annotation: annotationsOf(golden) },
    async () => {
      await passRate(
        async () => golden.reply,
        () => expectLabelledVerdict(golden),
        { runs: RUNS, minPasses: MIN_MATCHES },
      );
    },
  );
}

test.describe('Judge', { tag: '@golden' }, () => {
  test.skip(!LIVE, 'Needs RECTITUDE_LIVE=1 and Ollama with qwen3:8b');

  test.describe('on the core set', () => {
    for (const golden of CORE_CASES) goldenTest(golden);
  });

  test.describe('on UAT regressions', () => {
    for (const golden of UAT_REGRESSION_CASES) goldenTest(golden);
  });
});
