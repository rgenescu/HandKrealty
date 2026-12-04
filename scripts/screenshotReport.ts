import { chromium, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

/**
 * Screenshots a Playwright HTML report as PR evidence (see CLAUDE.md, "Pull
 * request evidence"). Opens the report straight from disk, no server needed.
 *
 * Usage: npm run report:screenshot -- <reportDir> <out.png> [test title to open]
 * With a test title, it also opens that test so its steps (e.g. passRate's
 * "run 3/5: PASS") are in the picture.
 */
const DEFAULT_REPORT_DIR = 'playwright-report';
const DEFAULT_OUT_FILE = 'pr-evidence/report.png';
const VIEWPORT = { width: 1280, height: 900 };

async function openTest(page: Page, title: string): Promise<void> {
  await page.getByText(title, { exact: false }).first().click();
  await page.getByText('Test Steps').waitFor();
}

async function screenshotReport(reportDir: string, outFile: string, testTitle: string | undefined): Promise<void> {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: VIEWPORT });
    await page.goto(pathToFileURL(resolve(reportDir, 'index.html')).href);
    // Every report header shows the run's total time once it has rendered.
    await page.getByText('Total time').waitFor();
    if (testTitle !== undefined) await openTest(page, testTitle);
    mkdirSync(dirname(resolve(outFile)), { recursive: true });
    await page.screenshot({ path: outFile, fullPage: true });
  } finally {
    await browser.close();
  }
}

const [reportDir = DEFAULT_REPORT_DIR, outFile = DEFAULT_OUT_FILE, testTitle] = process.argv.slice(2);
await screenshotReport(reportDir, outFile, testTitle);
process.stdout.write(`Saved ${outFile}\n`);
