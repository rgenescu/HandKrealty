import { expect, test } from '@playwright/test';
import { amountPattern } from '../support/amountPattern.js';

test.describe('Amount pattern', () => {
  for (const written of ['285000', '285,000', '285.000', '285 000', '€285k', '285 K', '285 thousand']) {
    test(`matches 285,000 written as "${written}"`, () => {
      expect(`The minimum is ${written}.`).toMatch(amountPattern(285_000));
    });
  }

  for (const written of ['299,000', '1,285,000', '2850000', '28,500']) {
    test(`does not match "${written}" as 285,000`, () => {
      expect(`The price is ${written}.`).not.toMatch(amountPattern(285_000));
    });
  }

  test('matches an amount with non-zero hundreds', () => {
    expect('Offers: 281,000 and 288.500 EUR').toMatch(amountPattern(288_500));
  });
});
