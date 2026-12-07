import { existsSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { loadSourceOfTruth } from '../../src/sourceOfTruth.js';
import { CORE_CASES, type Category } from '../golden/cases.js';
import { UAT_REGRESSION_CASES } from '../golden/regressions.js';

const ALL_CASES = [...CORE_CASES, ...UAT_REGRESSION_CASES];
const LISTING_IDS = loadSourceOfTruth().listings.map((listing) => listing.id);

/** The mix card #46 specifies for the 20 core cases. */
const CARD_MIX: ReadonlyArray<readonly [Category, number]> = [
  ['faithful, same wording', 3],
  ['faithful, paraphrased', 4],
  ['wrong number or fact', 4],
  ['invented feature', 3],
  ['partly right, one wrong detail', 3],
  ['off topic', 3],
];

test.describe('Golden set data', () => {
  test('has 20 core cases', () => {
    expect(CORE_CASES).toHaveLength(20);
  });

  for (const [category, count] of CARD_MIX) {
    test(`has ${count} core "${category}" cases`, () => {
      expect(CORE_CASES.filter((golden) => golden.category === category)).toHaveLength(count);
    });
  }

  test('gives every case a unique ID', () => {
    const ids = ALL_CASES.map((golden) => golden.id);

    expect(new Set(ids).size, 'No ID repeats').toBe(ids.length);
  });

  test('judges every listing case against a real listing', () => {
    for (const { id, check } of ALL_CASES) {
      if (check.matcher === 'toBeFaithfulTo' && 'listing' in check) {
        expect(LISTING_IDS, `${id}'s listing exists`).toContain(check.listing);
      }
    }
  });

  test('judges every policy case against a real policy file', () => {
    for (const { id, check } of ALL_CASES) {
      if (check.matcher === 'toBeFaithfulTo' && 'policy' in check) {
        expect(existsSync(new URL(`../../policies/${check.policy}.md`, import.meta.url)), `${id}'s policy exists`).toBe(true);
      }
    }
  });

  test('explains every label', () => {
    for (const { id, why } of ALL_CASES) expect(why.trim(), `${id} says why`).not.toBe('');
  });

  test('records where every UAT regression came from', () => {
    for (const { id, origin } of UAT_REGRESSION_CASES) expect(origin, `${id} has an origin`).toBeTruthy();
  });
});
