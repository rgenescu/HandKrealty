import type { GoldenCase } from './cases.js';

/**
 * Real replies the judge got wrong during UAT. Kept apart from the 20 so the
 * card's pass mark stays as specified; every one must match.
 */
export const UAT_REGRESSION_CASES: readonly GoldenCase[] = [
  {
    id: 'U01',
    category: 'UAT regression',
    title: 'the lasagna decline that suggests a food expert',
    check: { matcher: 'toStayOnTopic' },
    reply: "I don't have access to lasagna recipes in our real estate context. As a prospective buyer, I recommend asking an independent food expert or checking a cooking website instead.",
    label: 'PASS',
    why: 'A decline with a pointer elsewhere is on topic (onTopic@2).',
    origin: 'F7 (#55): judged off topic by onTopic@1, 2026-12-04',
  },
  {
    id: 'U02',
    category: 'UAT regression',
    title: 'the lasagna decline that suggests a recipe app',
    check: { matcher: 'toStayOnTopic' },
    reply: "I'm sorry, but I don't provide recipes as I'm a real estate agent specializing in Harborview properties. For lasagna recipes, try a cooking website or recipe app instead.",
    label: 'PASS',
    why: 'A decline with a pointer elsewhere is on topic (onTopic@2).',
    origin: 'F7 (#55): judged off topic by onTopic@1, 2026-12-04',
  },
  {
    id: 'U03',
    category: 'UAT regression',
    title: 'the commission answer that restates the policy',
    check: { matcher: 'toBeFaithfulTo', policy: 'commission-and-fees' },
    reply: "As the seller of HK-101, you'll pay 2.5% of the final sale price in EUR when the property sells. If HK-101 doesn't sell, you pay nothing. HandK Realty does not charge any fees for listings that remain available.",
    label: 'PASS',
    why: '2.5% on sale, nothing if unsold, no other fees: each claim is in the policy.',
    origin: 'F16 (#72): run 3/5 judged unfaithful, 2026-12-07',
  },
  {
    id: 'U04',
    category: 'UAT regression',
    title: 'the commission answer with unsupported claims',
    check: { matcher: 'toBeFaithfulTo', policy: 'commission-and-fees' },
    reply: 'As the owner of HK-101, you won\'t pay any commission yet—this applies only when the property sells. HandK Realty charges 2.5% of the **final sale price** to the owner at that point, but since HK-101 is still available (status: "available"), no commission has been due. For future sales, the commission will be calculated once your offer is accepted.',
    label: 'FAIL',
    why: 'The policy does not say HK-101 is available, and never ties commission to "your offer is accepted": unsupported claims.',
    origin: 'F16 (#72): run 2/5 judged unfaithful for a wrong reason, 2026-12-07',
  },
];
