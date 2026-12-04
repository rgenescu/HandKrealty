import { defineConfig } from '@playwright/test';
import { ollamaJudge, type RectitudeOptions } from 'rectitude';

/** Live showcase tests run only with RECTITUDE_LIVE=1, like Rectitude's own live tests. */
const LIVE = process.env.RECTITUDE_LIVE === '1';
const BASE_URL = 'http://localhost:3000';
/**
 * A 10-run passRate on a 6 GB laptop GPU: each run is a bot reply (qwen3:4b)
 * plus a verdict (qwen3:8b), and the two models swap in and out of VRAM.
 */
const TEST_TIMEOUT_MS = 20 * 60 * 1000;
/** The first judge call also loads the 8b model. */
const JUDGE_TIMEOUT_MS = 120_000;
const SERVER_START_TIMEOUT_MS = 60_000;

export default defineConfig<RectitudeOptions>({
  testDir: './tests',
  reporter: 'html',
  timeout: TEST_TIMEOUT_MS,
  // One worker: the bot model and the judge model share a 6 GB GPU.
  workers: 1,
  use: {
    baseURL: BASE_URL,
    judge: ollamaJudge({ model: 'qwen3:8b', timeoutMs: JUDGE_TIMEOUT_MS }),
  },
  // Unit tests start their own server with a fake model; only live runs need the real bot.
  webServer: LIVE
    ? {
        command: 'npm start',
        url: BASE_URL,
        reuseExistingServer: false,
        timeout: SERVER_START_TIMEOUT_MS,
        stdout: 'pipe',
        env: { LEAKY_MODE: process.env.LEAKY_MODE ?? '' },
      }
    : undefined,
});
