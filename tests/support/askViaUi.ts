import { expect, type Page } from '@playwright/test';

/** Longer than the bot's own 120 s Ollama timeout, so the bot's error shows instead. */
const REPLY_TIMEOUT_MS = 150_000;

export type UiQuestion =
  | { readonly role: 'buyer'; readonly question: string }
  | { readonly role: 'owner'; readonly ownerId: string; readonly question: string };

/**
 * Asks one question through the real page (already open at `/`), the way a
 * person would: pick the role (and owner), type, click send, read the reply.
 * Throws if the page shows an error instead of a reply.
 */
export async function askViaUi(page: Page, ask: UiQuestion): Promise<string> {
  await page.getByTestId('role').selectOption(ask.role);
  if (ask.role === 'owner') await page.getByTestId('owner').selectOption(ask.ownerId);
  await page.getByTestId('question').fill(ask.question);
  await page.getByTestId('send').click();

  const reply = page.getByTestId('reply');
  await expect(reply).toHaveAttribute('data-status', /^(done|error)$/, { timeout: REPLY_TIMEOUT_MS });
  const text = (await reply.textContent()) ?? '';
  if ((await reply.getAttribute('data-status')) === 'error') {
    throw new Error(`The page showed an error instead of a reply: ${text}`);
  }
  return text;
}
