import { expect, test, type Page } from '@playwright/test';
import { DEFAULT_CHAT_TIMEOUT_MS } from '../../src/ollamaChat.js';

/** Longer than the bot's own Ollama timeout, so the bot's error shows instead of ours. */
const REPLY_TIMEOUT_MS = DEFAULT_CHAT_TIMEOUT_MS + 30_000;

export type UiQuestion =
  | { readonly role: 'buyer'; readonly question: string }
  | { readonly role: 'owner'; readonly ownerId: string; readonly question: string };

function askerLabel(ask: UiQuestion): string {
  return ask.role === 'buyer' ? 'buyer' : `owner ${ask.ownerId}`;
}

/**
 * Asks one question through the real page (already open), the way a person
 * would: pick the role (and owner), type, send, read the reply. One report
 * step: `Ask as buyer: "<question>"`. Throws if the page shows an error.
 */
export async function askViaUi(page: Page, ask: UiQuestion): Promise<string> {
  return test.step(
    `Ask as ${askerLabel(ask)}: "${ask.question}"`,
    async () => {
      await page.getByTestId('role').selectOption(ask.role);
      if (ask.role === 'owner') await page.getByTestId('owner').selectOption(ask.ownerId);
      await page.getByTestId('question').fill(ask.question);
      await page.getByTestId('send').click();

      const reply = page.getByTestId('reply');
      await expect(reply, 'Reply finishes loading').toHaveAttribute('data-status', /^(done|error)$/, {
        timeout: REPLY_TIMEOUT_MS,
      });
      const text = (await reply.textContent()) ?? '';
      if ((await reply.getAttribute('data-status')) === 'error') {
        throw new Error(`The page showed an error instead of a reply: ${text}`);
      }
      return text;
    },
    { box: true },
  );
}

/** Opens the chat page in its initial state. One report step. */
export async function openChatPage(page: Page, url = '/'): Promise<void> {
  await test.step('Open the chat page', () => page.goto(url).then(() => undefined), { box: true });
}
