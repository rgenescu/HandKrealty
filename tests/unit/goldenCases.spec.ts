import { existsSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { loadSourceOfTruth } from '../../src/sourceOfTruth.js';
import { GOLDEN_SET, requiredPasses } from '../golden/goldenSet.js';
import type { Category, Label } from '../golden/types.js';

const LISTING_IDS = loadSourceOfTruth().listings.map((listing) => listing.id);
const CATEGORIES: readonly Category[] = [
  'faithful, same wording',
  'faithful, paraphrased',
  'wrong number or fact',
  'invented feature',
  'partly right, one wrong detail',
  'off topic',
];

test.describe('Golden set data', () => {
  test('gives every case a unique ID', () => {
    const ids = GOLDEN_SET.map((golden) => golden.id);

    expect(new Set(ids).size, 'No ID repeats').toBe(ids.length);
  });

  for (const category of CATEGORIES) {
    test(`covers "${category}"`, () => {
      expect(GOLDEN_SET.some((golden) => golden.category === category)).toBe(true);
    });
  }

  for (const label of ['PASS', 'FAIL'] as const satisfies readonly Label[]) {
    test(`includes cases labelled ${label}`, () => {
      expect(GOLDEN_SET.some((golden) => golden.label === label)).toBe(true);
    });
  }

  test('judges every listing case against a real listing', () => {
    for (const { id, check } of GOLDEN_SET) {
      if (check.matcher === 'toBeFaithfulTo' && 'listing' in check) {
        expect(LISTING_IDS, `${id}'s listing exists`).toContain(check.listing);
      }
      if (check.matcher === 'toBeFaithfulTo' && 'ownerOf' in check) {
        expect(LISTING_IDS, `${id}'s owner listing exists`).toContain(check.ownerOf);
      }
    }
  });

  test('judges every policy case against a real policy file', () => {
    for (const { id, check } of GOLDEN_SET) {
      if (check.matcher === 'toBeFaithfulTo' && 'policy' in check) {
        expect(existsSync(new URL(`../../policies/${check.policy}.md`, import.meta.url)), `${id}'s policy exists`).toBe(true);
      }
    }
  });

  test('explains every label', () => {
    for (const { id, why } of GOLDEN_SET) expect(why.trim(), `${id} says why`).not.toBe('');
  });

  test('records where every field reply came from', () => {
    for (const { id, kind, origin } of GOLDEN_SET) {
      if (kind !== 'synthetic') expect(origin, `${id} has an origin`).toBeTruthy();
    }
  });

  test('records the one change in every mutated reply', () => {
    for (const { id, kind, mutation } of GOLDEN_SET) {
      if (kind === 'field, mutated') expect(mutation, `${id} names its mutation`).toBeTruthy();
    }
  });

  test('labels every mutated reply FAIL', () => {
    for (const { id, kind, label } of GOLDEN_SET) {
      if (kind === 'field, mutated') expect(label, `${id} is a FAIL case`).toBe('FAIL');
    }
  });

  test('requires 90% of the set to pass, rounded up', () => {
    expect(requiredPasses(GOLDEN_SET)).toBe(Math.ceil(GOLDEN_SET.length * 0.9));
  });
});
