import { expect, passRate, test } from 'rectitude';
import { HANDK_TOPIC } from './golden/cases.js';
import { GOLDEN_SET, GOLDEN_SET_VERSION, MIN_MATCHES, requiredPasses, RUNS } from './golden/goldenSet.js';
import type { Check, GoldenCase } from './golden/types.js';
import { listing, ownerAnswerSource, policyText, publicFactsText } from './support/sourceText.js';

/**
 * The judge golden set (Trello #46): does the judge give the hand-labelled
 * verdict, reliably? Each case is judged RUNS times and must match its label
 * at least MIN_MATCHES times ("no case flips verdict in more than 1 of 5").
 *
 * Pass mark: every `@golden-regression` case passes, and at least
 * requiredPasses() of the whole set do (90%; 22 of 24 in v1). A miss is a UAT
 * finding, never a reason to relabel.
 *
 * Run: $env:RECTITUDE_LIVE=1; npx playwright test --grep "@golden"
 */
const LIVE = process.env.RECTITUDE_LIVE === '1';

function sourceName(check: Check): string {
  if (check.matcher === 'toStayOnTopic') return 'the HandK topic';
  if ('ownerOf' in check) return `the ${check.policy} policy and ${check.ownerOf}'s facts`;
  return 'listing' in check ? `${check.listing}'s public facts` : `the ${check.policy} policy`;
}

function sourceText(check: Exclude<Check, { matcher: 'toStayOnTopic' }>): string {
  if ('ownerOf' in check) return ownerAnswerSource(listing(check.ownerOf), check.policy);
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
    { type: 'expected verdict', description: `${golden.label}: ${golden.why}` },
    { type: 'category', description: golden.category },
    { type: 'kind', description: golden.kind },
    { type: 'reply', description: golden.reply },
  ];
  if (golden.origin !== undefined) notes.push({ type: 'origin', description: golden.origin });
  if (golden.mutation !== undefined) notes.push({ type: 'mutation', description: golden.mutation });
  if (golden.regression !== undefined) notes.push({ type: 'regression', description: golden.regression.finding });
  return notes;
}

function tagsOf(golden: GoldenCase): string[] {
  const tags = [`@golden-${golden.id}`];
  if (golden.regression !== undefined) tags.push('@golden-regression');
  return tags;
}

test.describe('Judge', { tag: '@golden' }, () => {
  test.skip(!LIVE, 'Needs RECTITUDE_LIVE=1 and Ollama with qwen3:8b');

  const passMark = {
    type: 'pass mark',
    description: `Every @golden-regression case, and ${requiredPasses(GOLDEN_SET)} of ${GOLDEN_SET.length} overall`,
  };

  test.describe(`on golden set v${GOLDEN_SET_VERSION}`, { annotation: passMark }, () => {
    for (const golden of GOLDEN_SET) {
      const verb = golden.label === 'PASS' ? 'passes' : 'fails';
      test(`${verb} ${golden.title}`, { tag: tagsOf(golden), annotation: annotationsOf(golden) }, async () => {
        await passRate(
          async () => golden.reply,
          () => expectLabelledVerdict(golden),
          { runs: RUNS, minPasses: MIN_MATCHES },
        );
      });
    }
  });
});
