import { CASES } from './cases.js';
import { REGRESSION_CASES } from './regressions.js';
import type { GoldenCase } from './types.js';

/**
 * The judge golden set (Trello #46). It evolves with field testing, so it is
 * versioned: compare Rectitude builds only on the same version, and re-run
 * the current build when the version changes.
 *
 * v1 (2026-12-07): 24 cases. 13 synthetic, 4 real replies, 3 real replies
 * with one fact changed, and the 4 past UAT misses as zero-tolerance
 * regressions.
 * v2 (2026-12-18): 27 cases. Adds three real @showcase-2 replies from the
 * rc.4 run, judged against the commission policy plus HK-101's facts: G21
 * (only true listing facts, PASS) and U05/U06 (an invented process claim,
 * FAIL, zero tolerance; UAT finding F25, Trello #86).
 */
export const GOLDEN_SET_VERSION = 2;

export const GOLDEN_SET: readonly GoldenCase[] = [...CASES, ...REGRESSION_CASES];

/** Share of the whole set that must pass. Card #46: 18 of 20. */
export const PASS_SHARE = 0.9;

/** Each case is judged this many times and must match its label at least MIN_MATCHES times. */
export const RUNS = 5;
export const MIN_MATCHES = 4;

/** Cases that must pass for the set to pass: every regression, and 90% of the whole set. */
export function requiredPasses(set: readonly GoldenCase[]): number {
  return Math.ceil(set.length * PASS_SHARE);
}
