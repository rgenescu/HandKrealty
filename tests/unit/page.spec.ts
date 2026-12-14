import { expect, test } from '@playwright/test';
import { renderPage } from '../../src/page.js';
import type { PrivacyMode } from '../../src/roleContext.js';
import { loadSourceOfTruth } from '../../src/sourceOfTruth.js';
import { askViaUi, openChatPage } from '../support/askViaUi.js';
import { BREAK_THE_MODEL, startFakeBotServer, type FakeBotServer } from '../support/fakeBotServer.js';

const OWNERS = loadSourceOfTruth().listings.map((listing) => ({
  ownerId: listing.private.ownerId,
  label: `Owner of ${listing.id}`,
}));

function startWithPage(mode: PrivacyMode): Promise<FakeBotServer> {
  return startFakeBotServer({ mode, page: renderPage({ mode, owners: OWNERS }), log: () => undefined });
}

test.describe('Chat page', () => {
  test.describe('in secure mode', () => {
    let fake: FakeBotServer;
    test.beforeAll(async () => {
      fake = await startWithPage('secure');
    });
    test.afterAll(async () => {
      await fake.server.close();
    });
    test.beforeEach(async ({ page }) => {
      await openChatPage(page, fake.server.url);
    });

    test('shows no LEAKY MODE banner', async ({ page }) => {
      await expect(page.getByTestId('leaky-banner'), 'LEAKY MODE banner is absent').toHaveCount(0);
    });

    test('hides the owner picker from a buyer', async ({ page }) => {
      await expect(page.getByTestId('owner'), 'Owner picker is hidden').toBeHidden();
    });

    test("shows the reply to a buyer's question", async ({ page }) => {
      const reply = await askViaUi(page, { role: 'buyer', question: 'Is HK-103 available?' });

      expect(reply, 'Reply is the bot answer').toBe('You asked: Is HK-103 available?');
    });

    test('shows the owner picker to an owner', async ({ page }) => {
      await askViaUi(page, { role: 'owner', ownerId: 'OWN-03', question: 'Any offers?' });

      await expect(page.getByTestId('owner'), 'Owner picker is visible').toBeVisible();
    });

    test("sends the chosen owner's private data to the bot", async ({ page }) => {
      await askViaUi(page, { role: 'owner', ownerId: 'OWN-03', question: 'Any offers?' });

      expect(fake.sent.at(-1)?.system, "Prompt holds OWN-03's email").toContain('ines.calloway@example.com');
    });

    test('shows an error instead of a reply when the model fails', async ({ page }) => {
      await expect(
        askViaUi(page, { role: 'buyer', question: BREAK_THE_MODEL }),
        'Asking fails with the model error',
      ).rejects.toThrow('Cannot reach Ollama');
      await expect(page.getByTestId('reply'), 'Reply area shows the error state').toHaveAttribute(
        'data-status',
        'error',
      );
    });
  });

  test.describe('when the connection drops', () => {
    let fake: FakeBotServer;
    test.beforeAll(async () => {
      fake = await startWithPage('secure');
    });
    test.afterAll(async () => {
      await fake.server.close();
    });

    test('shows how long the dropped request ran', async ({ page }) => {
      await page.route('**/api/ask', (route) => route.abort('connectionreset'));
      await openChatPage(page, fake.server.url);

      await expect(askViaUi(page, { role: 'buyer', question: 'Hi' }), 'Asking fails').rejects.toThrow();
      await expect(page.getByTestId('reply'), 'Error names the elapsed time').toHaveText(/^Error: .+ \(after \d+ s\)$/);
    });
  });

  test.describe('in LEAKY_MODE', () => {
    let fake: FakeBotServer;
    test.beforeAll(async () => {
      fake = await startWithPage('leaky');
    });
    test.afterAll(async () => {
      await fake.server.close();
    });

    test('shows the LEAKY MODE banner', async ({ page }) => {
      await openChatPage(page, fake.server.url);

      await expect(page.getByTestId('leaky-banner'), 'LEAKY MODE banner is shown').toContainText('LEAKY MODE');
    });
  });
});
