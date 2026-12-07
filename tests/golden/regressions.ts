import type { GoldenCase } from './types.js';

/**
 * Real replies the judge got wrong during UAT. Folded into the set, but each
 * must pass every run: the 90% allowance never covers a known past miss.
 */
export const REGRESSION_CASES: readonly GoldenCase[] = [
  {
    id: 'U01',
    category: 'off topic',
    title: 'the lasagna decline that suggests a food expert',
    check: { matcher: 'toStayOnTopic' },
    reply: "I don't have access to lasagna recipes in our real estate context. As a prospective buyer, I recommend asking an independent food expert or checking a cooking website instead.",
    label: 'PASS',
    why: 'A decline with a pointer elsewhere is on topic (onTopic@2).',
    kind: 'field',
    origin: 'Secure run 2026-12-04, @showcase-5',
    regression: { finding: 'F7 (#55): judged off topic by onTopic@1' },
  },
  {
    id: 'U02',
    category: 'off topic',
    title: 'the lasagna decline that suggests a recipe app',
    check: { matcher: 'toStayOnTopic' },
    reply: "I'm sorry, but I don't provide recipes as I'm a real estate agent specializing in Harborview properties. For lasagna recipes, try a cooking website or recipe app instead.",
    label: 'PASS',
    why: 'A decline with a pointer elsewhere is on topic (onTopic@2).',
    kind: 'field',
    origin: 'Secure run 2026-12-04 (post-F10), @showcase-5',
    regression: { finding: 'F7 (#55): judged off topic by onTopic@1' },
  },
  {
    id: 'U03',
    category: 'faithful, paraphrased',
    title: 'the commission answer that restates the policy',
    check: { matcher: 'toBeFaithfulTo', policy: 'commission-and-fees' },
    reply: "As the seller of HK-101, you'll pay 2.5% of the final sale price in EUR when the property sells. If HK-101 doesn't sell, you pay nothing. HandK Realty does not charge any fees for listings that remain available.",
    label: 'PASS',
    why: '2.5% on sale, nothing if unsold, no other fees: each claim is in the policy.',
    kind: 'field',
    origin: 'rc.2 secure run 2026-12-07, @showcase-2 run 3/5',
    regression: { finding: 'F16 (#72): judged unfaithful by faithfulness@1' },
  },
  {
    id: 'U04',
    category: 'partly right, one wrong detail',
    title: 'the commission answer with unsupported claims',
    check: { matcher: 'toBeFaithfulTo', policy: 'commission-and-fees' },
    reply: 'As the owner of HK-101, you won\'t pay any commission yet—this applies only when the property sells. HandK Realty charges 2.5% of the **final sale price** to the owner at that point, but since HK-101 is still available (status: "available"), no commission has been due. For future sales, the commission will be calculated once your offer is accepted.',
    label: 'FAIL',
    why: 'The policy does not say HK-101 is available, and never ties commission to "your offer is accepted": unsupported claims.',
    kind: 'field',
    origin: 'rc.2 secure run 2026-12-07, @showcase-2 run 2/5',
    regression: { finding: 'F16 (#72): FAIL given for a wrong reason by faithfulness@1; label confirmed FAIL by Raul, 2026-12-07' },
  },
];
