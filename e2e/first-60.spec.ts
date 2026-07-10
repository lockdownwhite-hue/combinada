import { mkdir } from "node:fs/promises";

import { expect, test, type Page } from "@playwright/test";

test.describe.configure({ mode: "serial" });
test.setTimeout(90_000);

const REPORT_DIR = process.env.FIRST_60_FOLDER ?? "reports/first-60-seconds";
const LAST_SEED_KEY = "combinada.lastSeed";

test("captures the first 60 seconds comprehension gate", async ({ page }) => {
  await mkdir(REPORT_DIR, { recursive: true });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.addInitScript(
    ([seedKey, seed]) => {
      window.localStorage.clear();
      window.localStorage.setItem(seedKey, seed);
    },
    [LAST_SEED_KEY, "first-60-gate"]
  );

  await page.goto("/");
  await expect(page.locator("canvas")).toBeVisible();
  await waitForArcadeState(page, { scene: "start" });
  await screenshot(page, "01-start.png");

  await clickGame(page, 640, 430);
  await waitForArcadeState(page, { scene: "matchday", fecha: 1 });
  await screenshot(page, "02-after-click-start.png");

  await page.waitForFunction(() => {
    const state = window.__COMBINADA_ARCADE_STATE;

    return Boolean(
      state &&
      state.scene === "matchday" &&
      state.ticketOfferCount === 3 &&
      state.selectedCount === 0 &&
      !state.canClose
    );
  });
  await screenshot(page, "03-first-decision.png");

  await clickGame(page, 472, 293);
  await waitForArcadeState(page, {
    scene: "matchday",
    selectedCount: 3,
    canClose: true,
    ticketMode: "sistema"
  });
  await page.waitForTimeout(250);
  await screenshot(page, "04-selected-boleto.png");
  await screenshot(page, "05-close-boleto-state.png");

  await clickGame(page, 1072, 582);
  await waitForArcadeState(page, { scene: "resolution" });
  await page.waitForFunction(() => {
    const state = window.__COMBINADA_ARCADE_STATE;

    return Boolean(
      state?.scene === "resolution" &&
      state.currentEventTitle &&
      state.legProgressCount > 0
    );
  });
  await screenshot(page, "06-first-resolution-event.png");
});

async function screenshot(page: Page, filename: string): Promise<void> {
  await page.screenshot({
    fullPage: false,
    path: `${REPORT_DIR}/${filename}`
  });
}

async function clickGame(page: Page, x: number, y: number): Promise<void> {
  await page.waitForFunction(
    () => {
      const canvas = document.querySelector("canvas");

      if (!canvas) {
        return false;
      }

      const rect = canvas.getBoundingClientRect();

      return rect.width > 0 && rect.height > 0;
    },
    undefined,
    { timeout: 5_000 }
  );

  const box = await page.evaluate(() => {
    const canvas = document.querySelector("canvas");

    if (!canvas) {
      return null;
    }

    const rect = canvas.getBoundingClientRect();

    return {
      x: rect.x,
      y: rect.y,
      width: rect.width,
      height: rect.height
    };
  });

  if (!box || box.width <= 0 || box.height <= 0) {
    throw new Error("Canvas not ready.");
  }

  await page.mouse.click(
    box.x + (x / 1280) * box.width,
    box.y + (y / 720) * box.height
  );
}

async function waitForArcadeState(
  page: Page,
  expected: Partial<ArcadeTestState>
): Promise<void> {
  await page.waitForFunction((expectedState) => {
    const state = window.__COMBINADA_ARCADE_STATE;

    if (!state) {
      return false;
    }

    return Object.entries(expectedState).every(
      ([key, value]) => state[key as keyof ArcadeTestState] === value
    );
  }, expected);
}

interface ArcadeTestState {
  readonly scene: string;
  readonly fecha: number | null;
  readonly selectedCount: number;
  readonly canClose: boolean;
  readonly ticketMode: "sistema" | "directo" | "seguro" | null;
  readonly ticketOfferCount: number;
  readonly currentEventTitle: string | null;
  readonly legProgressCount: number;
}
