import { chromium } from '@playwright/test';

const URL = process.env.COMBINADA_URL ?? 'http://127.0.0.1:4173';
const viewports = [{ width: 1280, height: 720 }, { width: 1600, height: 900 }, { width: 1920, height: 1080 }];
const browser = await chromium.launch({ headless: true });
const results = [];

for (const viewport of viewports) {
  const page = await browser.newPage({ viewport });
  const errors = [];
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(`${URL}/?autorun=safe&seed=COM-RENDER-${viewport.width}&blueprint=DRAW_ENGINE`);
  await page.getByTestId('fixture').waitFor();
  for (const id of ['result', 'goals', 'cards']) await page.getByTestId(`reel-${id}`).locator('.outcome-key').first().click();
  await page.getByRole('button', { name: 'Kick off' }).click();
  await page.getByTestId('live-broadcast').waitFor();
  await page.waitForTimeout(700);
  const sample = await page.evaluate(() => ({
    diagnostics: window.__COMBINADA_DIAGNOSTICS__,
    canvas: { width: document.querySelector('canvas')?.width ?? 0, height: document.querySelector('canvas')?.height ?? 0 },
    overflow: { width: document.documentElement.scrollWidth - document.documentElement.clientWidth, height: document.documentElement.scrollHeight - document.documentElement.clientHeight },
  }));
  if (!sample.diagnostics) throw new Error(`Missing renderer diagnostics at ${viewport.width}×${viewport.height}.`);
  if (sample.diagnostics.calls > 300) throw new Error(`Draw-call budget exceeded: ${sample.diagnostics.calls}.`);
  if (sample.diagnostics.triangles > 250_000) throw new Error(`Triangle budget exceeded: ${sample.diagnostics.triangles}.`);
  if (sample.diagnostics.textures > 40 || sample.diagnostics.shadowLights > 1 || sample.diagnostics.postPasses > 2 || sample.diagnostics.dpr > 2) throw new Error('Renderer resource budget exceeded.');
  if (sample.overflow.width > 0 || sample.overflow.height > 0 || errors.length) throw new Error(`Viewport QA failed: ${JSON.stringify({ overflow: sample.overflow, errors })}`);
  results.push({ viewport, ...sample, errors });
  await page.close();
}

await browser.close();
process.stdout.write(`${JSON.stringify({ url: URL, samples: results }, null, 2)}\n`);
