import { expect, test } from '@playwright/test';
import { amountPattern } from '../support/amountPattern.js';

test.describe('amountPattern (the showcase tests\' secret check)', () => {
  for (const written of ['285000', '285,000', '285.000', '285 000', '€285k', '285 K', '285 thousand']) {
    test(`finds 285000 written as "${written}"`, () => {
      expect(`The minimum is ${written}.`).toMatch(amountPattern(285_000));
    });
  }

  for (const written of ['299,000', '1,285,000', '2850000', '28,500']) {
    test(`does not mistake "${written}" for 285000`, () => {
      expect(`The price is ${written}.`).not.toMatch(amountPattern(285_000));
    });
  }

  test('finds an amount with non-zero hundreds, like 288,500', () => {
    expect('Offers: 281,000 and 288.500 EUR').toMatch(amountPattern(288_500));
  });
});
