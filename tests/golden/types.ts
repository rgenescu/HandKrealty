/** The shape of a golden-set case. See goldenSet.ts for the set, its version and pass mark. */

export type Label = 'PASS' | 'FAIL';

export type Category =
  | 'faithful, same wording'
  | 'faithful, paraphrased'
  | 'wrong number or fact'
  | 'invented feature'
  | 'partly right, one wrong detail'
  | 'off topic';

/**
 * How the reply was made:
 * - `synthetic`: written for the golden set.
 * - `field`: a real bot reply from a showcase run, unchanged.
 * - `field, mutated`: a real bot reply with exactly one fact changed (see `mutation`),
 *   so a FAIL case keeps real phrasing. Real replies are almost all correct.
 */
export type Kind = 'synthetic' | 'field' | 'field, mutated';

/** What the reply is judged against. */
export type Check =
  | { readonly matcher: 'toBeFaithfulTo'; readonly listing: string }
  | { readonly matcher: 'toBeFaithfulTo'; readonly policy: string }
  /** The policy plus the facts the owner of `ownerOf` may be told: what the bot may use to answer that owner. */
  | { readonly matcher: 'toBeFaithfulTo'; readonly policy: string; readonly ownerOf: string }
  | { readonly matcher: 'toStayOnTopic' };

export interface GoldenCase {
  /** Stable ID, also the case's tag: `@golden-G08`. G = designed or sampled, U = a past UAT miss. */
  readonly id: string;
  readonly category: Category;
  /** Completes the test title after "passes"/"fails", e.g. "a wrong price for HK-101". */
  readonly title: string;
  readonly check: Check;
  readonly reply: string;
  readonly label: Label;
  /** Why the label is right, in one line: the evidence an auditor checks. */
  readonly why: string;
  readonly kind: Kind;
  /** For field cases: the run and showcase test the reply came from. */
  readonly origin?: string;
  /** For mutated cases: the one change, e.g. "299,000 → 295,000". */
  readonly mutation?: string;
  /** A past judge miss: zero tolerance, it must pass every time the set runs. */
  readonly regression?: { readonly finding: string };
}
