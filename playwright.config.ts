import { defineConfig } from '@playwright/test';

/** Live bot + judge calls are slow on a laptop GPU; a 10-run passRate needs minutes. */
const TEST_TIMEOUT_MS = 5 * 60 * 1000;

export default defineConfig({
  testDir: './tests',
  reporter: 'html',
  timeout: TEST_TIMEOUT_MS,
  // One worker: the bot model and the judge model share a 6 GB GPU.
  workers: 1,
});
