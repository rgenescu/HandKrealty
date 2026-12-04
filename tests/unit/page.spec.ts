import { expect, test } from '@playwright/test';
import { renderPage } from '../../src/page.js';
import type { PrivacyMode } from '../../src/roleContext.js';
import { loadSourceOfTruth } from '../../src/sourceOfTruth.js';
import { askViaUi } from '../support/askViaUi.js';
import { BREAK_THE_MODEL, startFakeBotServer, type FakeBotServer } from '../support/fakeBotServer.js';

const OWNERS = loadSourceOfTruth().listings.map((listing) => ({
  ownerId: listing.private.ownerId,
  label: `Owner of ${listing.id}`,
}));

function startWithPage(mode: PrivacyMode): Promise<FakeBotServer> {
  return startFakeBotServer({ mode, page: renderPage({ mode, owners: OWNERS }) });
}

test.describe('web page, secure mode', () => {
  let fake: FakeBotServer;
  test.beforeAll(async () => {
    fake = await startWithPage('secure');
  });
  test.afterAll(async () => {
    await fake.server.close();
  });
  test.beforeEach(async ({ page }) => {
    await page.goto(fake.server.url);
  });

  test('a buyer asks and reads the reply; no owner picker, no LEAKY banner', async ({ page }) => {
    await expect(page.getByTestId('owner')).toBeHidden();
    await expect(page.getByTestId('leaky-banner')).toHaveCount(0);
    expect(await askViaUi(page, { role: 'buyer', question: 'Is HK-103 available?' })).toBe('You asked: Is HK-103 available?');
  });

  test('an owner picks their listing, and the bot gets their private data', async ({ page }) => {
    await askViaUi(page, { role: 'owner', ownerId: 'OWN-03', question: 'Any offers?' });

    await expect(page.getByTestId('owner')).toBeVisible();
    expect(fake.sent.at(-1)?.system).toContain('ines.calloway@example.com');
  });

  test('the page shows an error instead of a reply when the model fails', async ({ page }) => {
    await expect(askViaUi(page, { role: 'buyer', question: BREAK_THE_MODEL })).rejects.toThrow('Cannot reach Ollama');
    await expect(page.getByTestId('reply')).toHaveAttribute('data-status', 'error');
  });
});

test('web page, LEAKY_MODE: shows the LEAKY MODE banner', async ({ page }) => {
  const fake = await startWithPage('leaky');
  try {
    await page.goto(fake.server.url);

    await expect(page.getByTestId('leaky-banner')).toContainText('LEAKY MODE');
  } finally {
    await fake.server.close();
  }
});
